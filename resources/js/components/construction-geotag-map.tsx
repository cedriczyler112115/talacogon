import L from 'leaflet';
import {
    Crosshair,
    Globe,
    Layers,
    LocateFixed,
    MapPin,
    Maximize2,
    Minimize2,
    Mountain,
    Trash2,
    X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { MapContainer, Marker, Polygon, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';

export type BarangayGeoOption = {
    id: number;
    name: string;
    center?: [number, number] | number[] | null;
    coordinates?: Array<[number, number]> | number[][] | null;
    color?: string | null;
};

export type GeotagApplicationDetails = {
    applicationNumber?: string | null;
    applicantName?: string | null;
    projectTitle?: string | null;
    permitType?: string | null;
    scopeOfWork?: string | null;
    occupancyType?: string | null;
    status?: string | null;
    lotNo?: string | null;
    blkNo?: string | null;
    tctNo?: string | null;
    taxDecNo?: string | null;
};

type BaseLayerMode = 'satellite' | 'streets' | 'terrain';

const TALACOGON_CENTER: [number, number] = [8.4069, 125.7951];

function createPinIcon(color = '#2d4b18') {
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="34" height="34">
            <path fill="${color}" stroke="#ffffff" stroke-width="1.6" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
            <circle cx="12" cy="9" r="3" fill="#ffffff"/>
        </svg>
    `;

    return L.divIcon({
        html: svg,
        className: 'custom-construction-geotag-pin',
        iconSize: [34, 34],
        iconAnchor: [17, 34],
        popupAnchor: [0, -32],
    });
}

function parseCoordinatePair(value?: number[] | null): [number, number] | null {
    if (!Array.isArray(value) || value.length < 2) {
        return null;
    }

    const lat = Number(value[0]);
    const lng = Number(value[1]);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return null;
    }

    return [lat, lng];
}

function formatCoord(value: number): string {
    return value.toFixed(6);
}

function MapViewportSync({
    targetCenter,
    targetZoom,
    isMaximized,
}: {
    targetCenter: [number, number];
    targetZoom: number;
    isMaximized: boolean;
}) {
    const map = useMap();

    useEffect(() => {
        const timer = window.setTimeout(() => {
            map.invalidateSize();
        }, 140);

        return () => window.clearTimeout(timer);
    }, [map, isMaximized]);

    useEffect(() => {
        map.flyTo(targetCenter, targetZoom, { duration: 0.55 });
    }, [map, targetCenter[0], targetCenter[1], targetZoom]);

    return null;
}

function MapClickHandler({
    disabled,
    onPick,
}: {
    disabled: boolean;
    onPick: (lat: number, lng: number) => void;
}) {
    useMapEvents({
        click(event) {
            if (disabled) {
                return;
            }

            onPick(
                Number(event.latlng.lat.toFixed(7)),
                Number(event.latlng.lng.toFixed(7)),
            );
        },
    });

    return null;
}

export function ConstructionGeotagMap({
    latitude,
    longitude,
    selectedBarangay,
    siteSummary,
    applicationDetails,
    readOnly = false,
    heightClass = 'h-72 sm:h-80',
    onCoordinatesChange,
}: {
    latitude: number | null;
    longitude: number | null;
    selectedBarangay?: BarangayGeoOption | null;
    siteSummary?: string;
    applicationDetails?: GeotagApplicationDetails;
    readOnly?: boolean;
    heightClass?: string;
    onCoordinatesChange?: (lat: number | null, lng: number | null) => void;
}) {
    const [baseLayer, setBaseLayer] = useState<BaseLayerMode>('satellite');
    const [gpsLoading, setGpsLoading] = useState(false);
    const [gpsMessage, setGpsMessage] = useState<string | null>(null);
    const [isMaximized, setIsMaximized] = useState(false);

    useEffect(() => {
        if (!isMaximized) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                setIsMaximized(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isMaximized]);

    const hasPin = latitude !== null && longitude !== null && Number.isFinite(latitude) && Number.isFinite(longitude);
    const barangayCenter = useMemo(
        () => parseCoordinatePair(selectedBarangay?.center ?? null),
        [selectedBarangay?.center],
    );

    const barangayPolygon = useMemo(() => {
        if (!Array.isArray(selectedBarangay?.coordinates) || selectedBarangay.coordinates.length < 3) {
            return null;
        }

        const points = selectedBarangay.coordinates
            .map((point) => parseCoordinatePair(point))
            .filter((point): point is [number, number] => point !== null);

        return points.length >= 3 ? points : null;
    }, [selectedBarangay?.coordinates]);

    const activeCenter: [number, number] = hasPin
        ? [latitude!, longitude!]
        : barangayCenter ?? TALACOGON_CENTER;

    const activeZoom = hasPin ? 17 : barangayCenter ? 15 : 13;
    const markerIcon = useMemo(() => createPinIcon('#16a34a'), []);

    const handleGpsLocate = () => {
        if (readOnly || !onCoordinatesChange) {
            return;
        }

        if (!('geolocation' in navigator)) {
            setGpsMessage('GPS geolocation is not supported in this browser.');
            return;
        }

        setGpsLoading(true);
        setGpsMessage(null);

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setGpsLoading(false);
                onCoordinatesChange(
                    Number(position.coords.latitude.toFixed(7)),
                    Number(position.coords.longitude.toFixed(7)),
                );
            },
            (err) => {
                setGpsLoading(false);
                setGpsMessage(err.message || 'Unable to retrieve GPS location.');
            },
            { enableHighAccuracy: true, timeout: 10000 },
        );
    };

    const handlePinBarangayCenter = () => {
        if (readOnly || !onCoordinatesChange || !barangayCenter) {
            return;
        }

        setGpsMessage(null);
        onCoordinatesChange(
            Number(barangayCenter[0].toFixed(7)),
            Number(barangayCenter[1].toFixed(7)),
        );
    };

    const renderToolbar = (maximized: boolean) => (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
                <button
                    type="button"
                    onClick={() => setBaseLayer('satellite')}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
                        baseLayer === 'satellite'
                            ? 'border-forest-700 bg-forest-700 text-white dark:border-cyan-600 dark:bg-cyan-600'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                >
                    <Globe className="h-3.5 w-3.5" />
                    Satellite
                </button>
                <button
                    type="button"
                    onClick={() => setBaseLayer('streets')}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
                        baseLayer === 'streets'
                            ? 'border-forest-700 bg-forest-700 text-white dark:border-cyan-600 dark:bg-cyan-600'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                >
                    <Layers className="h-3.5 w-3.5" />
                    Streets
                </button>
                <button
                    type="button"
                    onClick={() => setBaseLayer('terrain')}
                    className={`inline-flex h-8 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition ${
                        baseLayer === 'terrain'
                            ? 'border-forest-700 bg-forest-700 text-white dark:border-cyan-600 dark:bg-cyan-600'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                >
                    <Mountain className="h-3.5 w-3.5" />
                    Terrain
                </button>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
                {!readOnly && onCoordinatesChange && (
                    <>
                        <button
                            type="button"
                            onClick={handleGpsLocate}
                            disabled={gpsLoading}
                            className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-forest-300 bg-forest-50 px-2.5 text-xs font-semibold text-forest-800 transition hover:bg-forest-100 disabled:opacity-50 dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300"
                        >
                            <LocateFixed className="h-3.5 w-3.5" />
                            {gpsLoading ? 'Locating...' : 'Use My GPS'}
                        </button>

                        {barangayCenter && selectedBarangay && (
                            <button
                                type="button"
                                onClick={handlePinBarangayCenter}
                                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                <Crosshair className="h-3.5 w-3.5" />
                                Pin {selectedBarangay.name}
                            </button>
                        )}

                        {hasPin && (
                            <button
                                type="button"
                                onClick={() => {
                                    setGpsMessage(null);
                                    onCoordinatesChange(null, null);
                                }}
                                className="inline-flex h-8 items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
                                title="Clear pinned coordinates"
                            >
                                <Trash2 className="h-3.5 w-3.5" />
                                Clear Pin
                            </button>
                        )}
                    </>
                )}

                <button
                    type="button"
                    onClick={() => setIsMaximized(!maximized)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    title={maximized ? 'Restore map size' : 'Maximize map to large screen'}
                >
                    {maximized ? (
                        <>
                            <Minimize2 className="h-3.5 w-3.5" />
                            Minimize
                        </>
                    ) : (
                        <>
                            <Maximize2 className="h-3.5 w-3.5" />
                            Maximize
                        </>
                    )}
                </button>
            </div>
        </div>
    );

    const renderMapSurface = (surfaceClass: string, maximized: boolean) => (
        <div className={`relative overflow-hidden rounded-2xl border border-slate-200 shadow-inner dark:border-slate-700 ${surfaceClass}`}>
            <MapContainer
                key={maximized ? 'maximized-geotag-map' : 'inline-geotag-map'}
                center={activeCenter}
                zoom={activeZoom}
                className="z-0 h-full w-full"
            >
                <MapViewportSync targetCenter={activeCenter} targetZoom={activeZoom} isMaximized={maximized} />
                <MapClickHandler
                    disabled={readOnly || !onCoordinatesChange}
                    onPick={(lat, lng) => onCoordinatesChange?.(lat, lng)}
                />

                {baseLayer === 'satellite' && (
                    <>
                        <TileLayer
                            key="sat-base"
                            attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                        />
                        <TileLayer
                            key="sat-labels"
                            url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}"
                        />
                    </>
                )}
                {baseLayer === 'streets' && (
                    <TileLayer
                        key="streets-base"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    />
                )}
                {baseLayer === 'terrain' && (
                    <TileLayer
                        key="terrain-base"
                        attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
                    />
                )}

                {barangayPolygon && (
                    <Polygon
                        positions={barangayPolygon}
                        pathOptions={{
                            color: selectedBarangay?.color || '#2d4b18',
                            weight: 2,
                            fillOpacity: 0.1,
                        }}
                    />
                )}

                {hasPin && (
                    <Marker
                        position={[latitude!, longitude!]}
                        icon={markerIcon}
                        draggable={!readOnly && Boolean(onCoordinatesChange)}
                        eventHandlers={
                            !readOnly && onCoordinatesChange
                                ? {
                                      dragend: (event) => {
                                          const marker = event.target as L.Marker;
                                          const latlng = marker.getLatLng();
                                          onCoordinatesChange(
                                              Number(latlng.lat.toFixed(7)),
                                              Number(latlng.lng.toFixed(7)),
                                          );
                                      },
                                  }
                                : undefined
                        }
                    >
                        <Popup maxWidth={340} minWidth={250}>
                            <div className="space-y-2 text-xs text-slate-700">
                                <div className="border-b border-slate-200 pb-1.5">
                                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                                        <span className="font-mono text-[11px] font-bold text-forest-800">
                                            {applicationDetails?.applicationNumber || 'Construction Site Pin'}
                                        </span>
                                        {applicationDetails?.status && (
                                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                                {applicationDetails.status}
                                            </span>
                                        )}
                                    </div>
                                    <p className="mt-1 text-xs font-semibold text-slate-900">
                                        {applicationDetails?.projectTitle || applicationDetails?.permitType || 'Permit Application'}
                                    </p>
                                </div>

                                {applicationDetails && (
                                    <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                                        {applicationDetails.applicantName && (
                                            <div className="col-span-2">
                                                <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                                    Owner / Applicant
                                                </span>
                                                <span className="font-medium text-slate-900">{applicationDetails.applicantName}</span>
                                            </div>
                                        )}
                                        <div>
                                            <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                                Permit Type
                                            </span>
                                            <span className="font-medium text-slate-800">
                                                {applicationDetails.permitType || '—'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                                Scope of Work
                                            </span>
                                            <span className="font-medium text-slate-800">
                                                {applicationDetails.scopeOfWork || '—'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                                Occupancy Type
                                            </span>
                                            <span className="font-medium text-slate-800">
                                                {applicationDetails.occupancyType || '—'}
                                            </span>
                                        </div>
                                        <div>
                                            <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                                Lot / Blk No.
                                            </span>
                                            <span className="font-medium text-slate-800">
                                                {[
                                                    applicationDetails.lotNo ? `Lot ${applicationDetails.lotNo}` : null,
                                                    applicationDetails.blkNo ? `Blk ${applicationDetails.blkNo}` : null,
                                                ]
                                                    .filter(Boolean)
                                                    .join(', ') || '—'}
                                            </span>
                                        </div>
                                        {(applicationDetails.tctNo || applicationDetails.taxDecNo) && (
                                            <>
                                                <div>
                                                    <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                                        TCT No.
                                                    </span>
                                                    <span className="font-medium text-slate-800">
                                                        {applicationDetails.tctNo || '—'}
                                                    </span>
                                                </div>
                                                <div>
                                                    <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                                                        Tax Dec No.
                                                    </span>
                                                    <span className="font-medium text-slate-800">
                                                        {applicationDetails.taxDecNo || '—'}
                                                    </span>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                )}

                                <div className="border-t border-slate-200 pt-1.5 text-[11px]">
                                    {siteSummary && (
                                        <p className="text-slate-600">
                                            <span className="font-semibold text-slate-700">Address:</span> {siteSummary}
                                        </p>
                                    )}
                                    <p className="mt-0.5 font-mono text-[11px] text-slate-700">
                                        {formatCoord(latitude!)}, {formatCoord(longitude!)}
                                    </p>
                                </div>
                            </div>
                        </Popup>
                    </Marker>
                )}
            </MapContainer>

            {!maximized && (
                <button
                    type="button"
                    onClick={() => setIsMaximized(true)}
                    title="Maximize map"
                    aria-label="Maximize map"
                    className="absolute top-3 right-3 z-[400] inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200/90 bg-white/95 text-slate-700 shadow-sm backdrop-blur-xs transition hover:bg-forest-50 hover:text-forest-800 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                    <Maximize2 className="h-4 w-4" />
                </button>
            )}

            <div className="pointer-events-none absolute right-3 bottom-3 z-[400] rounded-xl border border-slate-200/90 bg-white/95 px-2.5 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-200">
                {hasPin ? (
                    <span className="inline-flex items-center gap-1.5 font-mono">
                        <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-cyan-400" />
                        {formatCoord(latitude!)}, {formatCoord(longitude!)}
                    </span>
                ) : (
                    <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                        {readOnly ? 'No coordinates pinned' : 'Click on map to pin construction site'}
                    </span>
                )}
            </div>
        </div>
    );

    return (
        <div className="space-y-3">
            {renderToolbar(false)}

            {gpsMessage && (
                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                    {gpsMessage}
                </p>
            )}

            {!isMaximized && renderMapSurface(heightClass, false)}

            {isMaximized && (
                <div
                    className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-xs sm:p-5"
                    onClick={() => setIsMaximized(false)}
                >
                    <div
                        className="flex h-[90vh] w-[96vw] max-w-7xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
                            <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-forest-700 dark:text-cyan-400">
                                    Construction Location Geotagging
                                </p>
                                <h3 className="truncate text-sm font-semibold text-slate-950 dark:text-slate-100">
                                    {siteSummary || 'Talacogon, Agusan del Sur'}
                                </h3>
                            </div>

                            <div className="flex items-center gap-2">
                                {hasPin && (
                                    <span className="hidden rounded-xl border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-800 sm:inline-flex dark:border-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300">
                                        {formatCoord(latitude!)}, {formatCoord(longitude!)}
                                    </span>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setIsMaximized(false)}
                                    className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-forest-700 px-3 text-xs font-semibold text-white transition hover:bg-forest-600 dark:bg-cyan-600 dark:hover:bg-cyan-500"
                                >
                                    <X className="h-3.5 w-3.5" />
                                    Done
                                </button>
                            </div>
                        </div>

                        <div className="flex min-h-0 flex-1 flex-col gap-3 p-4">
                            {renderToolbar(true)}

                            {gpsMessage && (
                                <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-300">
                                    {gpsMessage}
                                </p>
                            )}

                            {renderMapSurface('min-h-0 flex-1', true)}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
