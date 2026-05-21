import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { addComplaint } from '../store/complaintSlice'
import { submitComplaint, analyzeImage, checkAIHealth } from '../services/complaintService'
import { useToast } from '../components/ui/Toast'
import Navbar from '../components/layout/Navbar'
import LocationPicker from '../components/map/LocationPicker'

const CATEGORIES = [
  { value: 'pothole',     label: 'Pothole',     icon: '🕳️' },
  { value: 'water_leak',  label: 'Water Leak',  icon: '💧' },
  { value: 'streetlight', label: 'Streetlight', icon: '💡' },
  { value: 'garbage',     label: 'Garbage',     icon: '🗑️' },
  { value: 'sewage',      label: 'Sewage',       icon: '🚿' },
  { value: 'electricity', label: 'Electricity', icon: '⚡' },
  { value: 'road_damage', label: 'Road Damage', icon: '🛣️' },
  { value: 'other',       label: 'Other',       icon: '📋' },
]

const KEYWORDS = {
  pothole:     ['pothole', 'hole', 'crater', 'road broken', 'broken road'],
  water_leak:  ['water', 'leak', 'pipe', 'flooding', 'flood', 'waterlogging'],
  streetlight: ['light', 'streetlight', 'lamp', 'dark', 'street light', 'no light'],
  garbage:     ['garbage', 'trash', 'waste', 'dustbin', 'litter', 'rubbish'],
  sewage:      ['sewage', 'drain', 'sewer', 'smell', 'stench', 'drainage'],
  electricity: ['electric', 'power', 'wire', 'current', 'short circuit', 'no power'],
  road_damage: ['road', 'pavement', 'footpath', 'sidewalk', 'broken'],
}

function detectCategory(text) {
  const lower = text.toLowerCase()
  for (const [cat, words] of Object.entries(KEYWORDS)) {
    if (words.some(w => lower.includes(w))) return cat
  }
  return ''
}

const SEVERITY_CONFIG = {
  critical: { color: '#ff4757', bg: 'rgba(255,71,87,0.1)',   label: '🔴 Critical',  priority: 1 },
  high:     { color: '#ffb547', bg: 'rgba(255,181,71,0.1)',  label: '🟠 High',      priority: 2 },
  medium:   { color: '#00c2ff', bg: 'rgba(0,194,255,0.1)',   label: '🔵 Medium',    priority: 3 },
  low:      { color: '#00e5a0', bg: 'rgba(0,229,160,0.1)',   label: '🟢 Low',       priority: 4 },
  unknown:  { color: '#555870', bg: 'rgba(85,88,112,0.1)',   label: '⚪ Unknown',   priority: 3 },
}

export default function SubmitComplaint() {
  const navigate  = useNavigate()
  const dispatch  = useDispatch()
  const toast     = useToast()
  const videoRef  = useRef(null)
  const streamRef = useRef(null)

  const [form, setForm] = useState({
    title: '', description: '', category: '',
    address: '', latitude: '', longitude: ''
  })
  const [image, setImage]             = useState(null)
  const [preview, setPreview]         = useState(null)
  const [error, setError]             = useState('')
  const [loading, setLoading]         = useState(false)
  const [locating, setLocating]       = useState(false)
  const [showMap, setShowMap]         = useState(false)
  const [showCamera, setShowCamera]   = useState(false)
  const [cameraReady, setCameraReady] = useState(false)
  const [step, setStep]               = useState(1)

  // AI states
  const [aiAnalyzing, setAiAnalyzing] = useState(false)
  const [aiResult, setAiResult]       = useState(null)
  const [imageError, setImageError]   = useState('')
  const [aiOnline, setAiOnline]       = useState(null) // null=checking, true/false

  // Check AI service health on mount
  useEffect(() => {
    checkAIHealth().then(online => {
      setAiOnline(online)
      if (!online) console.warn('AI service offline')
    })
  }, [])

  const handleChange = (e) => {
    const { name, value } = e.target
    const updates = { [name]: value }
    if (name === 'description' && !form.category) {
      const detected = detectCategory(value)
      if (detected) {
        updates.category = detected
        toast(`🤖 Auto-detected: ${detected.replace('_', ' ')}`, 'info')
      }
    }
    setForm(prev => ({ ...prev, ...updates }))
  }

  // ─── AI Image Analysis ──────────────────────────────
  const handleImage = async (file) => {
    if (!file) return
    setImageError('')
    setAiResult(null)

    // Show preview immediately
    setImage(file)
    setPreview(URL.createObjectURL(file))

    // Run AI analysis
    setAiAnalyzing(true)
    toast('🤖 Analyzing image with AI...', 'info')

    try {
      const result = await analyzeImage(file)
      setAiResult(result)

      if (result.offline) {
        // AI offline — accept image without validation
        toast('📸 Photo attached! (AI offline)', 'info')
        return
      }

      if (!result.valid_image) {
        // Reject invalid image
        setImage(null)
        setPreview(null)
        setImageError(result.message || 'Invalid image. Please upload a photo of the actual civic issue.')
        toast('❌ ' + result.message, 'error')
        return
      }

      // Auto-set category if pothole detected
      if (result.has_pothole && result.category === 'pothole') {
        setForm(prev => ({ ...prev, category: 'pothole' }))
        const conf = (result.confidence * 100).toFixed(0)
        toast(`🕳️ Pothole detected! ${conf}% confidence — ${result.severity} severity`, 'success')
      } else if (result.has_road) {
        toast('✅ Road image verified!', 'success')
      } else {
        toast('📸 Image accepted!', 'success')
      }

    } catch (err) {
      console.error('AI analysis error:', err)
      toast('📸 Photo attached!', 'info')
    } finally {
      setAiAnalyzing(false)
    }
  }

  // ─── Gallery Upload ──────────────────────────────────
  const handleGalleryUpload = (e) => {
    const file = e.target.files[0]
    if (file) handleImage(file)
  }

  // ─── Auto Location ───────────────────────────────────
  const handleAutoLocation = () => {
    if (!navigator.geolocation) {
      toast('Geolocation not supported', 'error')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude.toFixed(6)
        const lng = pos.coords.longitude.toFixed(6)
        setForm(prev => ({ ...prev, latitude: lat, longitude: lng }))
        setShowMap(true)
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
          )
          const data = await res.json()
          const addr = data.display_name?.split(',').slice(0, 4).join(', ') || ''
          setForm(prev => ({ ...prev, address: addr }))
          toast('📍 Location detected!', 'success')
        } catch {
          toast('📍 Location set!', 'info')
        }
        setLocating(false)
      },
      () => {
        toast('Could not access location. Enable GPS.', 'error')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const handleMapLocation = async (lat, lng) => {
    setForm(prev => ({
      ...prev,
      latitude:  lat.toFixed(6),
      longitude: lng.toFixed(6)
    }))
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
      )
      const data = await res.json()
      const addr = data.display_name?.split(',').slice(0, 4).join(', ') || ''
      setForm(prev => ({ ...prev, address: addr }))
    } catch {}
  }

  // ─── Camera ─────────────────────────────────────────
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }
      })
      streamRef.current = stream
      setCameraReady(false)
      setShowCamera(true)
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
        }
      }, 100)
    } catch (err) {
      if (err.name === 'NotAllowedError') toast('Camera permission denied.', 'error')
      else if (err.name === 'NotFoundError') toast('No camera found.', 'error')
      else toast('Camera unavailable. Use gallery.', 'error')
    }
  }

  const capturePhoto = () => {
    const video = videoRef.current
    if (!video || video.readyState < 2) {
      toast('Camera not ready. Try again.', 'error')
      return
    }
    const canvas = document.createElement('canvas')
    canvas.width  = video.videoWidth  || 640
    canvas.height = video.videoHeight || 480
    canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        if (!blob) { toast('Failed to capture. Use gallery.', 'error'); return }
        const file = new File([blob], `capture_${Date.now()}.jpg`, { type: 'image/jpeg' })
        stopCamera()
        handleImage(file)
      },
      'image/jpeg', 0.92
    )
  }

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach(t => t.stop())
    setCameraReady(false)
    setShowCamera(false)
  }

  // ─── Submit ──────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.category) { toast('Please select a category', 'error'); return }
    if (!form.title)    { toast('Please enter a title', 'error'); return }
    if (!form.description) { toast('Please add a description', 'error'); return }

    setLoading(true)
    setError('')
    try {
      const formData = new FormData()
      Object.entries(form).forEach(([k, v]) => { if (v) formData.append(k, v) })
      if (image) formData.append('image', image)

      // Include AI analysis results if available
      if (aiResult && aiResult.valid_image && !aiResult.offline) {
        if (aiResult.severity_score > 0) {
          const severityCfg = SEVERITY_CONFIG[aiResult.severity]
          if (severityCfg) formData.append('priority', severityCfg.priority)
        }
      }

      const res = await submitComplaint(formData)
      dispatch(addComplaint(res.data))
      toast('✅ Complaint submitted successfully!', 'success')
      setTimeout(() => navigate('/dashboard'), 1000)
    } catch (err) {
      const errors = err.response?.data
      const msg = typeof errors === 'object'
        ? Object.values(errors).flat().join(' ')
        : 'Failed to submit complaint.'
      setError(msg)
      toast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  const progress = (step / 3) * 100
  const selectedCategory = CATEGORIES.find(c => c.value === form.category)

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <Navbar />

      {/* Camera Modal */}
      {showCamera && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 1000,
          background: 'rgba(0,0,0,0.97)',
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
          gap: 20, padding: 20
        }}>
          <div style={{ fontSize: 13, color: '#8b90a7', letterSpacing: 1 }}>
            {cameraReady ? 'TAP 📸 TO CAPTURE' : 'LOADING CAMERA...'}
          </div>

          <div style={{
            position: 'relative', width: '100%', maxWidth: 480,
            borderRadius: 16, overflow: 'hidden',
            border: '2px solid rgba(0,194,255,0.3)',
            background: '#111'
          }}>
            <video
              ref={videoRef} autoPlay playsInline muted
              onLoadedMetadata={() => {
                setCameraReady(true)
                toast('📷 Camera ready!', 'info')
              }}
              style={{ width: '100%', display: 'block', borderRadius: 14 }}
            />
            {!cameraReady && (
              <div style={{
                position: 'absolute', inset: 0,
                display: 'flex', alignItems: 'center',
                justifyContent: 'center', background: '#111'
              }}>
                <span style={{
                  width: 32, height: 32,
                  border: '3px solid #00c2ff',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  display: 'inline-block',
                  animation: 'spin 0.8s linear infinite'
                }} />
              </div>
            )}
          </div>

          <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
            <button
              onClick={stopCamera}
              style={{
                width: 48, height: 48, borderRadius: '50%',
                background: 'rgba(255,71,87,0.2)',
                border: '2px solid rgba(255,71,87,0.5)',
                color: '#ff4757', fontSize: 20, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}
            >✕</button>

            <button
              onClick={capturePhoto}
              disabled={!cameraReady}
              style={{
                width: 72, height: 72, borderRadius: '50%',
                background: cameraReady ? '#00c2ff' : '#333',
                border: `4px solid ${cameraReady ? 'white' : '#555'}`,
                fontSize: 28, cursor: cameraReady ? 'pointer' : 'not-allowed',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: cameraReady ? '0 0 20px rgba(0,194,255,0.5)' : 'none',
                transition: 'all 0.2s'
              }}
            >📸</button>

            <div style={{ width: 48 }} />
          </div>

          <div style={{ fontSize: 11, color: '#555870' }}>
            {cameraReady
              ? 'Point camera at the civic issue and tap capture'
              : 'Please allow camera permission if prompted'}
          </div>
        </div>
      )}

      <div style={{ maxWidth: 680, margin: '0 auto', padding: '36px 24px' }}>

        {/* Header */}
        <div style={{ marginBottom: 28, animation: 'fadeUp 0.4s ease' }}>
          <div style={{
            display: 'flex', alignItems: 'center',
            justifyContent: 'space-between', marginBottom: 6
          }}>
            <div>
              <div style={{
                fontSize: 11, color: 'var(--text-dim)',
                letterSpacing: 2, textTransform: 'uppercase', marginBottom: 4
              }}>New Report</div>
              <h1 style={{ fontSize: 28, letterSpacing: '-0.5px' }}>Report an Issue</h1>
            </div>

            {/* AI Status Badge */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '6px 12px', borderRadius: 20,
              background: aiOnline === null
                ? 'rgba(85,88,112,0.2)'
                : aiOnline
                  ? 'rgba(0,229,160,0.1)'
                  : 'rgba(255,181,71,0.1)',
              border: `1px solid ${
                aiOnline === null ? 'rgba(85,88,112,0.3)'
                : aiOnline ? 'rgba(0,229,160,0.3)'
                : 'rgba(255,181,71,0.3)'
              }`,
              fontSize: 11, fontWeight: 600,
              color: aiOnline === null ? 'var(--text-dim)'
                : aiOnline ? 'var(--success)'
                : '#ffb547'
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: '50%',
                background: aiOnline === null ? 'var(--text-dim)'
                  : aiOnline ? 'var(--success)'
                  : '#ffb547',
                display: 'inline-block',
                animation: aiOnline ? 'pulse 2s infinite' : 'none'
              }} />
              {aiOnline === null ? 'Checking AI...'
                : aiOnline ? '🤖 AI Active'
                : '⚠️ AI Offline'}
            </div>
          </div>
          <p style={{ color: 'var(--text-muted)', marginTop: 6 }}>
            AI-powered detection routes your complaint to the right department automatically.
          </p>
        </div>

        {/* Progress Bar */}
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
            {['Category', 'Details', 'Location & Photo'].map((label, i) => (
              <div
                key={label}
                onClick={() => i + 1 < step && setStep(i + 1)}
                style={{
                  fontSize: 12, fontWeight: 600,
                  cursor: i + 1 < step ? 'pointer' : 'default',
                  color: step >= i + 1 ? 'var(--accent)' : 'var(--text-dim)',
                  transition: 'color 0.2s',
                  display: 'flex', alignItems: 'center', gap: 6
                }}
              >
                <span style={{
                  width: 20, height: 20, borderRadius: '50%',
                  background: step >= i + 1 ? 'var(--accent)' : 'var(--surface2)',
                  color: step >= i + 1 ? '#0f1117' : 'var(--text-dim)',
                  display: 'inline-flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 10, fontWeight: 800,
                  border: `1px solid ${step >= i + 1 ? 'var(--accent)' : 'var(--border)'}`
                }}>
                  {step > i + 1 ? '✓' : i + 1}
                </span>
                {label}
              </div>
            ))}
          </div>
          <div style={{ height: 3, background: 'var(--border)', borderRadius: 2 }}>
            <div style={{
              height: '100%', borderRadius: 2,
              background: 'linear-gradient(90deg, var(--accent), #0088bb)',
              width: `${progress}%`,
              transition: 'width 0.4s ease',
              boxShadow: '0 0 8px rgba(0,194,255,0.5)'
            }} />
          </div>
        </div>

        <form onSubmit={handleSubmit}>

          {/* ─── STEP 1 — Category ─────────────────────── */}
          {step === 1 && (
            <div className="card" style={{ animation: 'fadeUp 0.3s ease' }}>
              <h3 style={{ fontSize: 16, marginBottom: 4 }}>What type of issue is this?</h3>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20 }}>
                Select the category. Our AI will also auto-detect from your photo.
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                {CATEGORIES.map(({ value, label, icon }) => (
                  <div
                    key={value}
                    onClick={() => setForm(prev => ({ ...prev, category: value }))}
                    style={{
                      padding: '14px 8px', borderRadius: 10,
                      textAlign: 'center', cursor: 'pointer',
                      border: `2px solid ${form.category === value ? 'var(--accent)' : 'var(--border)'}`,
                      background: form.category === value ? 'var(--accent-dim)' : 'var(--surface2)',
                      transition: 'all 0.15s',
                      transform: form.category === value ? 'scale(1.04)' : 'scale(1)',
                    }}
                  >
                    <div style={{ fontSize: 26, marginBottom: 6 }}>{icon}</div>
                    <div style={{
                      fontSize: 11, fontWeight: 600,
                      color: form.category === value ? 'var(--accent)' : 'var(--text-muted)'
                    }}>{label}</div>
                  </div>
                ))}
              </div>

              <button
                type="button"
                className="btn-primary"
                onClick={() => form.category && setStep(2)}
                disabled={!form.category}
                style={{ width: '100%', padding: 13, marginTop: 20, fontSize: 15 }}
              >
                Next: Add Details →
              </button>
            </div>
          )}

          {/* ─── STEP 2 — Details ──────────────────────── */}
          {step === 2 && (
            <div className="card" style={{ animation: 'fadeUp 0.3s ease' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
                <span style={{ fontSize: 28 }}>{selectedCategory?.icon}</span>
                <div>
                  <h3 style={{ fontSize: 16 }}>Describe the issue</h3>
                  <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {selectedCategory?.label}
                  </p>
                </div>
              </div>

              {error && (
                <div style={{
                  background: 'rgba(255,71,87,0.1)', color: '#ff4757',
                  border: '1px solid rgba(255,71,87,0.2)',
                  padding: '10px 14px', borderRadius: 8,
                  fontSize: 13, marginBottom: 16
                }}>⚠️ {error}</div>
              )}

              <div style={{ marginBottom: 16 }}>
                <label style={{
                  fontSize: 11, fontWeight: 700, color: 'var(--text-dim)',
                  display: 'block', marginBottom: 8,
                  letterSpacing: 1, textTransform: 'uppercase'
                }}>Title *</label>
                <input
                  name="title" value={form.title}
                  onChange={handleChange} required
                  placeholder="e.g. Large pothole near bus stop"
                />
              </div>

              <div style={{ marginBottom: 20 }}>
                <label style={{
                  fontSize: 11, fontWeight: 700, color: 'var(--text-dim)',
                  display: 'block', marginBottom: 8,
                  letterSpacing: 1, textTransform: 'uppercase'
                }}>Description *</label>
                <textarea
                  name="description" value={form.description}
                  onChange={handleChange} required rows={4}
                  placeholder="Describe the issue — size, severity, how long it's been there..."
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  type="button" className="btn-outline"
                  onClick={() => setStep(1)}
                  style={{ flex: 1, padding: 12 }}
                >← Back</button>
                <button
                  type="button" className="btn-primary"
                  onClick={() => (form.title && form.description) && setStep(3)}
                  disabled={!form.title || !form.description}
                  style={{ flex: 2, padding: 12, fontSize: 15 }}
                >Next: Location & Photo →</button>
              </div>
            </div>
          )}

          {/* ─── STEP 3 — Location + Photo ─────────────── */}
          {step === 3 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'fadeUp 0.3s ease' }}>

              {/* Location Card */}
              <div className="card">
                <h3 style={{ fontSize: 16, marginBottom: 4 }}>📍 Location</h3>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                  Set the exact location of the issue.
                </p>

                <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                  <button
                    type="button"
                    onClick={handleAutoLocation}
                    disabled={locating}
                    style={{
                      flex: 1, padding: '11px', borderRadius: 8,
                      border: '1.5px solid var(--accent)',
                      background: 'var(--accent-dim)', color: 'var(--accent)',
                      fontWeight: 700, fontSize: 13, cursor: locating ? 'not-allowed' : 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6
                    }}
                  >
                    {locating ? (
                      <>
                        <span style={{
                          width: 14, height: 14, border: '2px solid var(--accent)',
                          borderTopColor: 'transparent', borderRadius: '50%',
                          display: 'inline-block', animation: 'spin 0.8s linear infinite'
                        }} />
                        Detecting...
                      </>
                    ) : '📍 Auto-Detect My Location'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowMap(!showMap)}
                    style={{
                      padding: '11px 16px', borderRadius: 8,
                      border: '1.5px solid var(--border)',
                      background: showMap ? 'var(--accent-dim)' : 'transparent',
                      color: showMap ? 'var(--accent)' : 'var(--text-muted)',
                      fontWeight: 600, fontSize: 13, cursor: 'pointer'
                    }}
                  >🗺️ {showMap ? 'Hide' : 'Show'} Map</button>
                </div>

                {showMap && (
                  <div style={{ marginBottom: 14 }}>
                    <LocationPicker
                      lat={form.latitude}
                      lng={form.longitude}
                      onLocationChange={handleMapLocation}
                    />
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                  <input
                    name="latitude" value={form.latitude}
                    onChange={handleChange} placeholder="Latitude"
                    style={{ flex: 1, fontSize: 13 }}
                  />
                  <input
                    name="longitude" value={form.longitude}
                    onChange={handleChange} placeholder="Longitude"
                    style={{ flex: 1, fontSize: 13 }}
                  />
                </div>

                <input
                  name="address" value={form.address}
                  onChange={handleChange}
                  placeholder="Address (auto-filled from GPS or type manually)"
                />

                {form.latitude && form.longitude && (
                  <div style={{
                    marginTop: 10, fontSize: 12, color: 'var(--success)',
                    display: 'flex', alignItems: 'center', gap: 6
                  }}>
                    ✅ Location: {parseFloat(form.latitude).toFixed(4)}, {parseFloat(form.longitude).toFixed(4)}
                  </div>
                )}
              </div>

              {/* Photo Card */}
              <div className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                  <h3 style={{ fontSize: 16 }}>📸 Photo Evidence</h3>
                  {aiOnline && (
                    <div style={{
                      fontSize: 10, fontWeight: 700, letterSpacing: 0.5,
                      color: 'var(--accent)', background: 'var(--accent-dim)',
                      border: '1px solid rgba(0,194,255,0.2)',
                      padding: '3px 8px', borderRadius: 6
                    }}>🤖 AI DETECTION ON</div>
                  )}
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
                  {aiOnline
                    ? 'AI will validate your image and auto-detect potholes.'
                    : 'A photo helps authorities verify and prioritize your complaint.'}
                </p>

                {/* AI Analyzing Indicator */}
                {aiAnalyzing && (
                  <div style={{
                    background: 'rgba(0,194,255,0.05)',
                    border: '1px solid rgba(0,194,255,0.2)',
                    borderRadius: 10, padding: '14px 16px',
                    display: 'flex', alignItems: 'center', gap: 12,
                    marginBottom: 14
                  }}>
                    <span style={{
                      width: 20, height: 20,
                      border: '2px solid var(--accent)',
                      borderTopColor: 'transparent',
                      borderRadius: '50%',
                      display: 'inline-block',
                      animation: 'spin 0.8s linear infinite',
                      flexShrink: 0
                    }} />
                    <div>
                      <div style={{ fontSize: 13, color: 'var(--accent)', fontWeight: 600 }}>
                        🤖 AI analyzing image...
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
                        Checking for road, potholes, and civic issues
                      </div>
                    </div>
                  </div>
                )}

                {/* Image Error */}
                {imageError && (
                  <div style={{
                    background: 'rgba(255,71,87,0.08)',
                    border: '1px solid rgba(255,71,87,0.25)',
                    borderRadius: 10, padding: '14px 16px',
                    marginBottom: 14
                  }}>
                    <div style={{ fontSize: 13, color: '#ff4757', fontWeight: 700, marginBottom: 4 }}>
                      ❌ Image Rejected by AI
                    </div>
                    <div style={{ fontSize: 13, color: '#ff4757' }}>{imageError}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 8 }}>
                      Please upload a clear photo of the actual civic problem (road, pothole, streetlight, etc.)
                    </div>
                  </div>
                )}

                {/* AI Result */}
                {aiResult && aiResult.valid_image && !aiResult.offline && !aiAnalyzing && (
                  <div style={{
                    background: 'rgba(0,229,160,0.06)',
                    border: '1px solid rgba(0,229,160,0.2)',
                    borderRadius: 10, padding: '14px 16px',
                    marginBottom: 14
                  }}>
                    <div style={{
                      fontSize: 11, fontWeight: 700, color: 'var(--success)',
                      letterSpacing: 1, textTransform: 'uppercase', marginBottom: 10
                    }}>
                      🤖 AI Analysis Result
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 10 }}>
                      {[
                        {
                          label: 'Road Detected',
                          value: aiResult.has_road ? '✅ Yes' : '⚠️ No',
                          color: aiResult.has_road ? 'var(--success)' : 'var(--warning)'
                        },
                        {
                          label: 'Potholes Found',
                          value: aiResult.has_pothole
                            ? `✅ ${aiResult.pothole_count} found`
                            : '❌ None',
                          color: aiResult.has_pothole ? 'var(--success)' : 'var(--text-muted)'
                        },
                        {
                          label: 'Severity',
                          value: aiResult.severity !== 'unknown'
                            ? SEVERITY_CONFIG[aiResult.severity]?.label || aiResult.severity
                            : '—',
                          color: SEVERITY_CONFIG[aiResult.severity]?.color || 'var(--text-muted)'
                        },
                      ].map(({ label, value, color }) => (
                        <div key={label} style={{
                          background: 'var(--surface2)', borderRadius: 8, padding: '10px 12px'
                        }}>
                          <div style={{
                            fontSize: 9, color: 'var(--text-dim)',
                            textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4
                          }}>{label}</div>
                          <div style={{ fontSize: 12, fontWeight: 700, color }}>{value}</div>
                        </div>
                      ))}
                    </div>

                    {aiResult.confidence > 0 && (
                      <div style={{ marginBottom: 8 }}>
                        <div style={{
                          display: 'flex', justifyContent: 'space-between',
                          fontSize: 11, color: 'var(--text-muted)', marginBottom: 4
                        }}>
                          <span>Detection Confidence</span>
                          <span style={{ fontWeight: 700, color: 'var(--success)' }}>
                            {(aiResult.confidence * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div style={{ height: 4, background: 'var(--border)', borderRadius: 2 }}>
                          <div style={{
                            height: '100%', borderRadius: 2,
                            background: 'var(--success)',
                            width: `${aiResult.confidence * 100}%`,
                            transition: 'width 0.5s ease'
                          }} />
                        </div>
                      </div>
                    )}

                    {aiResult.message && (
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        {aiResult.message}
                      </div>
                    )}
                  </div>
                )}

                {/* Preview */}
                {preview && !imageError && (
                  <div style={{ position: 'relative', marginBottom: 14 }}>
                    <img
                      src={preview} alt="preview"
                      style={{
                        width: '100%', maxHeight: 220,
                        objectFit: 'cover', borderRadius: 10, display: 'block'
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setImage(null)
                        setPreview(null)
                        setAiResult(null)
                        setImageError('')
                      }}
                      style={{
                        position: 'absolute', top: 8, right: 8,
                        background: 'rgba(0,0,0,0.75)', color: 'white',
                        border: 'none', borderRadius: '50%',
                        width: 30, height: 30, cursor: 'pointer',
                        fontSize: 13, display: 'flex',
                        alignItems: 'center', justifyContent: 'center'
                      }}
                    >✕</button>
                    {!aiAnalyzing && aiResult?.valid_image && !aiResult.offline && (
                      <div style={{
                        position: 'absolute', bottom: 8, left: 8,
                        background: 'rgba(0,229,160,0.9)', color: '#0f1117',
                        padding: '3px 10px', borderRadius: 20,
                        fontSize: 11, fontWeight: 700
                      }}>✅ AI Verified</div>
                    )}
                  </div>
                )}

                {/* Upload Options (shown when no image or image was rejected) */}
                {(!preview || imageError) && !aiAnalyzing && (
                  <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
                    <div
                      onClick={() => document.getElementById('imageInput').click()}
                      style={{
                        flex: 1, border: '2px dashed var(--border)',
                        borderRadius: 10, padding: '24px 16px',
                        textAlign: 'center', cursor: 'pointer',
                        background: 'var(--surface2)', transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = 'var(--accent)'
                        e.currentTarget.style.background  = 'var(--accent-dim)'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = 'var(--border)'
                        e.currentTarget.style.background  = 'var(--surface2)'
                      }}
                    >
                      <div style={{ fontSize: 32, marginBottom: 8 }}>🖼️</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                        Upload from Gallery
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
                        JPG, PNG, WEBP
                      </div>
                    </div>

                    <div
                      onClick={startCamera}
                      style={{
                        flex: 1, border: '2px dashed var(--border)',
                        borderRadius: 10, padding: '24px 16px',
                        textAlign: 'center', cursor: 'pointer',
                        background: 'var(--surface2)', transition: 'all 0.2s'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.borderColor = 'var(--accent)'
                        e.currentTarget.style.background  = 'var(--accent-dim)'
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.borderColor = 'var(--border)'
                        e.currentTarget.style.background  = 'var(--surface2)'
                      }}
                    >
                      <div style={{ fontSize: 32, marginBottom: 8 }}>📷</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 600 }}>
                        Take Live Photo
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
                        Use camera
                      </div>
                    </div>
                  </div>
                )}

                <input
                  id="imageInput" type="file"
                  accept="image/*" onChange={handleGalleryUpload}
                  style={{ display: 'none' }}
                />
              </div>

              {/* Summary + Submit */}
              <div className="card" style={{
                background: 'rgba(0,194,255,0.04)',
                border: '1px solid rgba(0,194,255,0.15)'
              }}>
                <h3 style={{
                  fontSize: 13, marginBottom: 14,
                  color: 'var(--accent)', letterSpacing: 1,
                  textTransform: 'uppercase'
                }}>📋 Summary</h3>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 20 }}>
                  {[
                    { label: 'Category', value: form.category.replace('_', ' ') },
                    { label: 'Title',    value: form.title || '—' },
                    {
                      label: 'Location',
                      value: form.address
                        ? form.address.split(',').slice(0, 2).join(',').trim()
                        : form.latitude
                          ? 'GPS coordinates set'
                          : '⚠️ Not set'
                    },
                    {
                      label: 'Photo + AI',
                      value: imageError
                        ? '❌ Rejected'
                        : image && aiResult?.valid_image
                          ? `✅ Verified${aiResult.has_pothole ? ' (Pothole found)' : ''}`
                          : image
                            ? '📸 Attached'
                            : '⚠️ No photo'
                    },
                  ].map(({ label, value }) => (
                    <div key={label} style={{
                      background: 'var(--surface2)', borderRadius: 8, padding: '10px 12px'
                    }}>
                      <div style={{
                        fontSize: 10, color: 'var(--text-dim)',
                        textTransform: 'uppercase', letterSpacing: 1, marginBottom: 3
                      }}>{label}</div>
                      <div style={{
                        fontSize: 13, color: 'var(--text)',
                        fontWeight: 500, textTransform: 'capitalize'
                      }}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Priority from AI */}
                {aiResult?.valid_image && aiResult.severity !== 'unknown' && !aiResult.offline && (
                  <div style={{
                    background: SEVERITY_CONFIG[aiResult.severity]?.bg,
                    border: `1px solid ${SEVERITY_CONFIG[aiResult.severity]?.color}44`,
                    borderRadius: 8, padding: '10px 14px',
                    marginBottom: 16, fontSize: 13,
                    color: SEVERITY_CONFIG[aiResult.severity]?.color,
                    display: 'flex', alignItems: 'center', gap: 8
                  }}>
                    <span style={{ fontWeight: 700 }}>🤖 AI Priority:</span>
                    {SEVERITY_CONFIG[aiResult.severity]?.label}
                    <span style={{ fontSize: 11, color: 'inherit', opacity: 0.7 }}>
                      (auto-assigned based on detection)
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    type="button" className="btn-outline"
                    onClick={() => setStep(2)}
                    style={{ flex: 1, padding: 12 }}
                  >← Edit</button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={loading || aiAnalyzing || !!imageError}
                    style={{ flex: 2, padding: 12, fontSize: 15 }}
                  >
                    {loading ? (
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
                        <span style={{
                          width: 16, height: 16,
                          border: '2px solid #0f1117',
                          borderTopColor: 'transparent',
                          borderRadius: '50%',
                          display: 'inline-block',
                          animation: 'spin 0.8s linear infinite'
                        }} />
                        Submitting...
                      </span>
                    ) : aiAnalyzing ? '🤖 AI Analyzing...' : '🚀 Submit Complaint'}
                  </button>
                </div>

                {imageError && (
                  <div style={{
                    marginTop: 10, fontSize: 12,
                    color: '#ff4757', textAlign: 'center'
                  }}>
                    ⚠️ Please fix the image issue before submitting
                  </div>
                )}
              </div>

            </div>
          )}
        </form>
      </div>
    </div>
  )
}