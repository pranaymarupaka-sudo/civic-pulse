import { useEffect, useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Navigation, MapPin, AlertTriangle, ExternalLink } from 'lucide-react';
import {
  fetchComplaints,
  selectAllComplaints,
  selectComplaintsStatus,
  selectComplaintsError,
} from '../store/complaintsSlice';
import { useGeolocation } from '../hooks/useGeolocation';
import {
  Card,
  CardHeader,
  CardBody,
  StatusBadge,
  PriorityBadge,
  Button,
  LoadingSpinner,
  ErrorState,
} from '../components/common';
import {
  DEFAULT_MAP_CENTER,
  PRIORITY_COLORS,
  CATEGORY_COLORS,
  CATEGORY_LIST,
} from '../constants';
import { calculateDistanceKm } from '../utils/formatters';

function createColorPin(color) {
  return L.divIcon({
    className: 'civic-map-pin',
    html: `<div style="
      width: 24px;
      height: 24px;
      border-radius: 50% 50% 50% 0;
      background: ${color};
      transform: rotate(-45deg);
      border: 2.5px solid #ffffff;
      box-shadow: 0 2px 6px rgba(0,0,0,0.35);
    "></div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 24],
    popupAnchor: [0, -24],
  });
}

function RecenterMap({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.flyTo([center.lat, center.lng], 13, { duration: 0.9 });
    }
  }, [center, map]);
  return null;
}

export function CityMapPage() {
  const dispatch = useDispatch();
  const complaints = useSelector(selectAllComplaints);
  const status = useSelector(selectComplaintsStatus);
  const error = useSelector(selectComplaintsError);

  const { location, loading: geoLoading, error: geoError, requestLocation } = useGeolocation();
  const [colorMode, setColorMode] = useState('priority'); // 'priority' | 'category'
  const [categoryFilter, setCategoryFilter] = useState('');
  const [tileError, setTileError] = useState(false);
  const [flyTarget, setFlyTarget] = useState(null);
  const mapRef = useRef(null);

  useEffect(() => {
    if (status === 'idle') dispatch(fetchComplaints());
  }, [dispatch, status]);

  useEffect(() => {
    if (location) {
      setFlyTarget({ lat: location.lat, lng: location.lng });
    }
  }, [location]);

  const userOrigin = location || DEFAULT_MAP_CENTER;

  const visibleComplaints = useMemo(
    () =>
      complaints.filter((c) => {
        if (
          typeof c.latitude !== 'number' ||
          typeof c.longitude !== 'number' ||
          Number.isNaN(c.latitude) ||
          Number.isNaN(c.longitude)
        ) {
          return false;
        }
        if (categoryFilter && c.category !== categoryFilter) return false;
        return true;
      }),
    [complaints, categoryFilter]
  );

  const nearbyList = useMemo(() => {
    return visibleComplaints
      .map((c) => ({
        ...c,
        distanceKm: calculateDistanceKm(userOrigin.lat, userOrigin.lng, c.latitude, c.longitude),
      }))
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
      .slice(0, 6);
  }, [visibleComplaints, userOrigin]);

  const legend = colorMode === 'priority' ? PRIORITY_COLORS : CATEGORY_COLORS;

  if (status === 'loading' && complaints.length === 0) {
    return <LoadingSpinner message="Loading map markers..." />;
  }

  if (status === 'failed' && complaints.length === 0) {
    return (
      <ErrorState
        title="Could not load map complaints"
        message={error}
        onRetry={() => dispatch(fetchComplaints())}
      />
    );
  }

  return (
    <div className="flex-col gap-5">
      <div className="page-header">
        <div>
          <h1 className="page-title">Interactive City Map</h1>
          <p className="page-subtitle">
            Explore live civic issue locations, filter categories, and discover nearby reports.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <select
            aria-label="Color markers by"
            value={colorMode}
            onChange={(e) => setColorMode(e.target.value)}
            className="form-select"
            style={{ width: 170 }}
          >
            <option value="priority">Color by Priority</option>
            <option value="category">Color by Category</option>
          </select>

          <select
            aria-label="Filter map by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="form-select"
            style={{ width: 170 }}
          >
            <option value="">All Categories</option>
            {CATEGORY_LIST.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <Button
            variant="primary"
            loading={geoLoading}
            onClick={() => requestLocation(true)}
          >
            <Navigation size={15} /> Find My Location
          </Button>
        </div>
      </div>

      {geoError && (
        <div className="alert alert-warning">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>{geoError} Showing nearby complaints relative to city center.</span>
        </div>
      )}

      {tileError && (
        <div className="alert alert-info">
          <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            Map tiles could not load from OpenStreetMap (offline or blocked network). You can still
            browse nearby complaints in the panel on the right.
          </span>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 flex-wrap text-xs">
        <span className="font-bold text-muted" style={{ textTransform: 'uppercase' }}>
          {colorMode === 'priority' ? 'Priority Legend:' : 'Category Legend:'}
        </span>
        {Object.entries(legend).map(([label, color]) => (
          <span key={label} className="flex items-center gap-1 font-medium">
            <span
              style={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                background: color,
                display: 'inline-block',
              }}
            />
            {label}
          </span>
        ))}
      </div>

      {/* Map + Nearby List */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2.2fr) minmax(270px, 1fr)', gap: 20 }}>
        <div className="map-wrapper">
          <MapContainer
            ref={mapRef}
            center={[DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng]}
            zoom={12}
            style={{ height: '100%', width: '100%' }}
            scrollWheelZoom
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              eventHandlers={{
                tileerror: () => setTileError(true),
              }}
            />

            <RecenterMap center={flyTarget} />

            {/* User Location Marker */}
            {location && (
              <CircleMarker
                center={[location.lat, location.lng]}
                radius={10}
                pathOptions={{
                  color: '#0d9488',
                  fillColor: '#14b8a6',
                  fillOpacity: 0.55,
                  weight: 3,
                }}
              >
                <Popup>
                  <strong>{location.isFallback ? 'City Center (Default)' : 'Your Location'}</strong>
                  <div style={{ fontSize: '0.78rem' }}>
                    {location.lat}, {location.lng}
                  </div>
                </Popup>
              </CircleMarker>
            )}

            {/* Complaint Markers */}
            {visibleComplaints.map((c) => {
              const color =
                colorMode === 'priority'
                  ? PRIORITY_COLORS[c.priority] || '#0d9488'
                  : CATEGORY_COLORS[c.category] || '#0d9488';

              return (
                <Marker
                  key={c.id}
                  position={[c.latitude, c.longitude]}
                  icon={createColorPin(color)}
                >
                  <Popup maxWidth={260}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        #{c.id}: {c.title}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <StatusBadge status={c.status} />
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#475569' }}>
                        {c.address}
                      </div>
                      <Link
                        to={`/complaints/${c.id}`}
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 600,
                          color: '#0d9488',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                      >
                        View Details <ExternalLink size={12} />
                      </Link>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        </div>

        {/* Nearby Complaints Panel */}
        <Card style={{ alignSelf: 'start' }}>
          <CardHeader
            title="Nearby Complaints"
            action={<MapPin size={16} className="text-muted" />}
          />
          <CardBody className="flex-col gap-3">
            <p className="text-xs text-muted">
              Sorted by distance from{' '}
              {location && !location.isFallback ? 'your GPS location' : 'city center'}.
            </p>
            {nearbyList.map((c) => (
              <div
                key={c.id}
                style={{
                  paddingBottom: 12,
                  borderBottom: '1px solid var(--border-color)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-muted">#{c.id} · {c.category}</span>
                  <span className="badge badge-primary" style={{ fontSize: '0.68rem' }}>
                    {c.distanceKm} km
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFlyTarget({ lat: c.latitude, lng: c.longitude })}
                  className="font-semibold text-sm"
                  style={{
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    textAlign: 'left',
                    marginTop: 4,
                    cursor: 'pointer',
                    color: 'var(--text-primary)',
                  }}
                >
                  {c.title}
                </button>
                <div className="flex items-center justify-between" style={{ marginTop: 6 }}>
                  <StatusBadge status={c.status} />
                  <Link
                    to={`/complaints/${c.id}`}
                    className="text-xs font-semibold"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    Open →
                  </Link>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
