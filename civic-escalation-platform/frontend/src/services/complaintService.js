import api from './api'

const AI_SERVICE_URL = 'http://127.0.0.1:8001'

// ─── Complaint CRUD ──────────────────────────────────
export const submitComplaint = (data) =>
  api.post('/complaints/', data, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })

export const getMyComplaints = () =>
  api.get('/complaints/mine/')

export const getAllComplaints = (params) =>
  api.get('/complaints/all/', { params })

export const getComplaintDetail = (id) =>
  api.get(`/complaints/${id}/`)

export const updateComplaintStatus = (id, status) =>
  api.post(`/complaints/${id}/status/`, { status })

export const deleteComplaint = (id) =>
  api.delete(`/complaints/${id}/delete/`)

// ─── Upvote ──────────────────────────────────────────
export const toggleUpvote = (id) =>
  api.post(`/complaints/${id}/upvote/`)

export const getUpvoteStatus = (id) =>
  api.get(`/complaints/${id}/upvote/status/`)

// ─── Community Feed ───────────────────────────────────
export const getCommunityFeed = (params) =>
  api.get('/complaints/feed/', { params })

// ─── Public Stats (no auth) ───────────────────────────
export const getPublicStats = () =>
  api.get('/complaints/public/stats/')

// ─── AI Service ──────────────────────────────────────

/**
 * Analyze image for potholes + road detection
 * Uses the YOLOv8 fine-tuned model
 */
export const analyzeImage = async (imageFile) => {
  try {
    const formData = new FormData()
    formData.append('file', imageFile)
    const res = await fetch(`${AI_SERVICE_URL}/ai/analyze-image/`, {
      method: 'POST',
      body: formData
    })
    if (!res.ok) throw new Error(`AI service error: ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn('AI service unavailable:', err.message)
    return {
      valid_image:      true,
      has_road:         true,
      has_pothole:      false,
      pothole_count:    0,
      confidence:       0,
      severity:         'unknown',
      severity_score:   0,
      category:         'other',
      rejection_reason: null,
      message:          'AI service offline — image accepted',
      detections:       [],
      offline:          true
    }
  }
}

/**
 * Quick road/civic-image validation
 * Returns { valid: bool, reason: string }
 */
export const validateImage = async (imageFile) => {
  try {
    const formData = new FormData()
    formData.append('file', imageFile)
    const res = await fetch(`${AI_SERVICE_URL}/ai/validate-road-image/`, {
      method: 'POST',
      body: formData
    })
    if (!res.ok) throw new Error(`Validation error: ${res.status}`)
    return await res.json()
  } catch (err) {
    console.warn('Validation service unavailable:', err.message)
    return { valid: true, reason: 'Validation skipped — service offline' }
  }
}

/**
 * Check if AI service is running
 */
export const checkAIHealth = async () => {
  try {
    const res = await fetch(`${AI_SERVICE_URL}/health`, { signal: AbortSignal.timeout(2000) })
    const data = await res.json()
    return data.status === 'ok'
  } catch {
    return false
  }
}