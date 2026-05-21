import { useEffect, useRef } from 'react'
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix default marker icon
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

// Custom cyan marker
const cyanIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
})

function DraggableMarker({ position, onMove }) {
  const markerRef = useRef(null)

  useMapEvents({
    click(e) {
      onMove(e.latlng.lat, e.latlng.lng)
    }
  })

  if (!position.lat || !position.lng) return null

  return (
    <Marker
      draggable
      position={[position.lat, position.lng]}
      icon={cyanIcon}
      ref={markerRef}
      eventHandlers={{
        dragend() {
          const m = markerRef.current
          if (m) {
            const { lat, lng } = m.getLatLng()
            onMove(lat, lng)
          }
        }
      }}
    />
  )
}

export default function LocationPicker({ lat, lng, onLocationChange }) {
  const defaultCenter = [19.0760, 72.8777] // Mumbai default
  const center = lat && lng ? [parseFloat(lat), parseFloat(lng)] : defaultCenter

  return (
    <div style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid var(--border)' }}>
      <MapContainer
        center={center}
        zoom={lat && lng ? 15 : 11}
        style={{ height: 240, width: '100%' }}
        key={`${lat}-${lng}`}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <DraggableMarker
          position={{ lat: parseFloat(lat) || null, lng: parseFloat(lng) || null }}
          onMove={onLocationChange}
        />
      </MapContainer>
      <div style={{
        background: 'var(--surface2)', padding: '8px 12px',
        fontSize: 11, color: 'var(--text-dim)', textAlign: 'center'
      }}>
        📍 Click map or drag pin to set exact location
      </div>
    </div>
  )
}