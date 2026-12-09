import { useEffect, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import { AppShell } from '@/components/app-shell';
import { MapContainer, Marker, Polygon, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { DynamicGISLayer, LayerCategory, MetadataField } from '@/data/dynamic-layers';
import {
    Circle,
    Crosshair,
    Database,
    Edit3,
    Eye,
    EyeOff,
    FileText,
    Globe,
    Info,
    Layers,
    Map,
    MapPin,
    Maximize2,
    Minimize2,
    Mountain,
    Move,
    Plus,
    RefreshCw,
    Save,
    Search,
    Square,
    Tag,
    Trash2,
    Triangle,
    TriangleAlert,
    Wand2,
    X,
} from 'lucide-react';
export interface LibCategory {
    id: number;
    name: string;
    type: string;
    description?: string;
}

export interface LibStatus {
    id: number;
    name: string;
    type: string;
    color?: string;
    description?: string;
}

export interface LibBarangayItem {
    id: number;
    code: string;
    name: string;
    district: string;
    population_2020: number;
}

export interface GisLocationTag {
    id: number;
    title: string;
    barangay_id?: number | null;
    barangay_name?: string | null;
    barangay?: LibBarangayItem | null;
    category: string;
    status: string;
    latitude: number;
    longitude: number;
    color: string;
    description?: string | null;
    custom_fields?: MetadataField[];
    customFields?: MetadataField[];
}

interface MapsProps {
    initialLayers?: DynamicGISLayer[];
    initialLocationTags?: GisLocationTag[];
    categories?: LibCategory[];
    statuses?: LibStatus[];
    barangays?: LibBarangayItem[];
}

const talacogonCenter: [number, number] = [8.4069, 125.7951];

function createLocationTagIcon(color: string = '#ef4444') {
    const svgString = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="32" height="32">
            <path fill="${color}" stroke="#ffffff" stroke-width="1.5" d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
            <circle cx="12" cy="9" r="2.8" fill="#ffffff"/>
        </svg>
    `;
    return L.divIcon({
        html: svgString,
        className: 'custom-location-tag-marker',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -30],
    });
}

function MapCtrlInteractHandler() {
    const map = useMap();
    const [isCtrlPressed, setIsCtrlPressed] = useState<boolean>(false);
    const [showCtrlHint, setShowCtrlHint] = useState<boolean>(false);

    useEffect(() => {
        map.dragging.disable();
        map.scrollWheelZoom.disable();

        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Control' || e.key === 'Meta' || e.ctrlKey || e.metaKey) {
                setIsCtrlPressed(true);
                setShowCtrlHint(false);
                map.dragging.enable();
                map.scrollWheelZoom.enable();
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            if (e.key === 'Control' || e.key === 'Meta' || (!e.ctrlKey && !e.metaKey)) {
                setIsCtrlPressed(false);
                map.dragging.disable();
                map.scrollWheelZoom.disable();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
        };
    }, [map]);

    useEffect(() => {
        const container = map.getContainer();
        let hintTimer: ReturnType<typeof setTimeout>;

        const triggerHint = () => {
            if (!isCtrlPressed) {
                setShowCtrlHint(true);
                clearTimeout(hintTimer);
                hintTimer = setTimeout(() => setShowCtrlHint(false), 2200);
            }
        };

        const handleWheel = (e: WheelEvent) => {
            if (!e.ctrlKey && !e.metaKey) {
                triggerHint();
            }
        };

        const handleMouseDown = (e: MouseEvent) => {
            if (!e.ctrlKey && !e.metaKey) {
                triggerHint();
            }
        };

        container.addEventListener('wheel', handleWheel, { passive: true });
        container.addEventListener('mousedown', handleMouseDown);

        return () => {
            container.removeEventListener('wheel', handleWheel);
            container.removeEventListener('mousedown', handleMouseDown);
            clearTimeout(hintTimer);
        };
    }, [map, isCtrlPressed]);

    if (!showCtrlHint && isCtrlPressed) return null;

    return (
        <div
            className={`absolute top-4 left-1/2 -translate-x-1/2 z-[4000] pointer-events-none transition-all duration-300 ${showCtrlHint ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
                }`}
        >
            <div className="rounded-xl bg-slate-950/90 text-white text-xs font-bold px-3.5 py-2 shadow-2xl border border-white/20 backdrop-blur-md flex items-center gap-2">
                <span className="rounded bg-brand-500 px-1.5 py-0.5 text-[10px] text-white font-mono">Ctrl</span>
                <span>Hold Ctrl to drag map or scroll-zoom</span>
            </div>
        </div>
    );
}

function MapAutoFitter({ locationTags }: { locationTags: GisLocationTag[] }) {
    const map = useMap();

    useEffect(() => {
        if (locationTags && locationTags.length > 0) {
            const validPoints = locationTags
                .filter((t) => typeof t.latitude === 'number' && typeof t.longitude === 'number')
                .map((t) => [t.latitude, t.longitude] as [number, number]);

            if (validPoints.length > 0) {
                const bounds = L.latLngBounds(validPoints);
                map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 });
                return;
            }
        }
        map.setView(talacogonCenter, 13);
    }, [map]);

    return null;
}

function MapFlyTo({ targetCenter }: { targetCenter: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (targetCenter) {
            map.flyTo(targetCenter, 14, { duration: 1.0 });
        }
    }, [targetCenter, map]);
    return null;
}

function MapResizeHandler({ isFullscreen }: { isFullscreen: boolean }) {
    const map = useMap();
    useEffect(() => {
        const timer = setTimeout(() => {
            map.invalidateSize();
        }, 150);
        return () => clearTimeout(timer);
    }, [isFullscreen, map]);
    return null;
}

function MapClickHandler({
    isEditing,
    clickMode,
    isTaggingLocationMode,
    onAddPoint,
    onMoveShapeToClick,
    onDropLocationTag,
    onMapCenterChange,
}: {
    isEditing: boolean;
    clickMode: 'add-point' | 'relocate-shape';
    isTaggingLocationMode: boolean;
    onAddPoint: (lat: number, lng: number) => void;
    onMoveShapeToClick: (lat: number, lng: number) => void;
    onDropLocationTag: (lat: number, lng: number) => void;
    onMapCenterChange: (lat: number, lng: number) => void;
}) {
    const map = useMapEvents({
        click(e) {
            if (isTaggingLocationMode) {
                onDropLocationTag(e.latlng.lat, e.latlng.lng);
            } else if (isEditing) {
                if (clickMode === 'relocate-shape') {
                    onMoveShapeToClick(e.latlng.lat, e.latlng.lng);
                } else {
                    onAddPoint(e.latlng.lat, e.latlng.lng);
                }
            }
        },
        moveend() {
            const center = map.getCenter();
            onMapCenterChange(center.lat, center.lng);
        },
    });
    return null;
}

export default function Maps({
    initialLayers = [],
    initialLocationTags = [],
    categories = [],
    statuses = [],
    barangays = [],
}: MapsProps) {
    const [gisLayers, setGisLayers] = useState<DynamicGISLayer[]>(initialLayers);
    const [locationTags, setLocationTags] = useState<GisLocationTag[]>(initialLocationTags);
    const [selectedLayer, setSelectedLayer] = useState<DynamicGISLayer | null>(null);
    const [hoveredLayerId, setHoveredLayerId] = useState<string | number | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('All');
    const [barangayFilter, setBarangayFilter] = useState<string>('All');
    const [activeTab, setActiveTab] = useState<'layers' | 'tags'>('layers');
    const [selectedBaseLayer, setSelectedBaseLayer] = useState<'satellite' | 'terrain' | 'streets'>('satellite');
    const [isFullscreenMap, setIsFullscreenMap] = useState(false);
    const [currentMapCenter, setCurrentMapCenter] = useState<[number, number]>(talacogonCenter);
    const [flyToCenter, setFlyToCenter] = useState<[number, number] | null>(null);

    // Dynamic Layer Visual Reshaper State
    const [editingLayer, setEditingLayer] = useState<DynamicGISLayer | null>(null);
    const [editableCoordinates, setEditableCoordinates] = useState<[number, number][]>([]);
    const [clickMode, setClickMode] = useState<'add-point' | 'relocate-shape'>('add-point');
    const [isTaggingLocationMode, setIsTaggingLocationMode] = useState(false);

    // Modals
    const [isAddLayerModalOpen, setIsAddLayerModalOpen] = useState(false);
    const [layerFormData, setLayerFormData] = useState({
        id: undefined as number | string | undefined,
        name: '',
        category: 'Infrastructure',
        color: '#10b981',
        borderColor: '#047857',
        description: '',
        customFields: [] as MetadataField[],
    });

    const [isTagModalOpen, setIsTagModalOpen] = useState(false);
    const [tagFormData, setTagFormData] = useState<GisLocationTag>({
        id: 0,
        title: '',
        barangay_id: null,
        barangay_name: '',
        category: 'Flood Control',
        status: 'Active',
        latitude: talacogonCenter[0],
        longitude: talacogonCenter[1],
        color: '#ef4444',
        description: '',
        customFields: [],
    });

    useEffect(() => { setGisLayers(initialLayers); }, [initialLayers]);
    useEffect(() => { setLocationTags(initialLocationTags); }, [initialLocationTags]);

    const handleToggleVisibility = (targetLayer: DynamicGISLayer) => {
        router.patch(`/gis-map-layers/${targetLayer.id}/toggle`, {}, {
            preserveScroll: true,
            onSuccess: () => {
                setGisLayers((prev) => prev.map((l) => (l.id === targetLayer.id ? { ...l, visible: !l.visible } : l)));
            },
        });
    };

    const handleStartVisualEdit = (layer: DynamicGISLayer) => {
        setEditingLayer(layer);
        setEditableCoordinates([...layer.coordinates]);
        setClickMode('add-point');
    };

    const handleAddPointOnMap = (lat: number, lng: number) => {
        setEditableCoordinates((prev) => [...prev, [lat, lng]]);
    };

    const handleRelocateShapeToLocation = (targetLat: number, targetLng: number) => {
        if (editableCoordinates.length === 0) return;
        const currentCentroid: [number, number] = [
            editableCoordinates.reduce((sum, pt) => sum + pt[0], 0) / editableCoordinates.length,
            editableCoordinates.reduce((sum, pt) => sum + pt[1], 0) / editableCoordinates.length,
        ];
        const latOffset = targetLat - currentCentroid[0];
        const lngOffset = targetLng - currentCentroid[1];
        setEditableCoordinates((prev) => prev.map(([lat, lng]) => [lat + latOffset, lng + lngOffset]));
    };

    const handleSaveVisualEdit = () => {
        if (!editingLayer) return;
        router.put(
            `/gis-map-layers/${editingLayer.id}`,
            {
                name: editingLayer.name,
                category: editingLayer.category,
                color: editingLayer.color,
                border_color: editingLayer.borderColor || editingLayer.color,
                visible: editingLayer.visible,
                description: editingLayer.description,
                coordinates: editableCoordinates,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingLayer(null);
                },
            }
        );
    };

    const handleOpenAddLayerModal = (layerToEdit?: DynamicGISLayer) => {
        if (layerToEdit) {
            setLayerFormData({
                id: layerToEdit.id,
                name: layerToEdit.name,
                category: layerToEdit.category,
                color: layerToEdit.color,
                borderColor: layerToEdit.borderColor || layerToEdit.color,
                description: layerToEdit.description || '',
                customFields: layerToEdit.customFields ? [...layerToEdit.customFields] : [],
            });
        } else {
            setLayerFormData({
                id: undefined,
                name: '',
                category: categories.length > 0 ? categories[0].name : 'Infrastructure',
                color: '#10b981',
                borderColor: '#047857',
                description: '',
                customFields: [
                    { label: 'Project Engineer', value: 'Engr. J. Dela Cruz' },
                    { label: 'Estimated Budget', value: '₱12,500,000' },
                ],
            });
        }
        setIsAddLayerModalOpen(true);
    };

    const handleSaveLayerForm = (e: React.FormEvent) => {
        e.preventDefault();
        const center: [number, number] = editableCoordinates.length > 0 ? editableCoordinates[0] : currentMapCenter;
        const defaultPolygon: [number, number][] = [
            [center[0] - 0.003, center[1] - 0.003],
            [center[0] + 0.003, center[1] - 0.003],
            [center[0] + 0.003, center[1] + 0.003],
            [center[0] - 0.003, center[1] + 0.003],
        ];

        if (layerFormData.id) {
            router.put(
                `/gis-map-layers/${layerFormData.id}`,
                {
                    name: layerFormData.name,
                    category: layerFormData.category,
                    color: layerFormData.color,
                    border_color: layerFormData.borderColor,
                    description: layerFormData.description,
                    custom_fields: layerFormData.customFields.filter((f) => f.label.trim() !== ''),
                },
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setIsAddLayerModalOpen(false);
                    },
                }
            );
        } else {
            router.post(
                '/gis-map-layers',
                {
                    name: layerFormData.name,
                    category: layerFormData.category,
                    shape_type: 'polygon',
                    color: layerFormData.color,
                    border_color: layerFormData.borderColor,
                    visible: true,
                    description: layerFormData.description || 'Custom dynamic GIS map layer.',
                    custom_fields: layerFormData.customFields.filter((f) => f.label.trim() !== ''),
                    center: center,
                    coordinates: defaultPolygon,
                },
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setIsAddLayerModalOpen(false);
                    },
                }
            );
        }
    };

    const handleDeleteLayer = (layerId: string | number) => {
        if (confirm('Are you sure you want to delete this layer from the database?')) {
            router.delete(`/gis-map-layers/${layerId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    if (selectedLayer?.id === layerId) setSelectedLayer(null);
                    if (editingLayer?.id === layerId) setEditingLayer(null);
                },
            });
        }
    };

    const handleStartTaggingLocationMode = () => {
        setIsTaggingLocationMode(true);
        setEditingLayer(null);
    };

    const handleDropLocationTagOnMap = (lat: number, lng: number) => {
        setIsTaggingLocationMode(false);
        setTagFormData({
            id: 0,
            title: '',
            barangay_id: null,
            barangay_name: '',
            category: categories.length > 0 ? categories[0].name : 'Flood Control',
            status: statuses.length > 0 ? statuses[0].name : 'Active',
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
            color: '#ef4444',
            description: '',
            customFields: [
                { label: 'Inspector', value: 'Engr. R. Santos' },
                { label: 'Priority', value: 'High' },
            ],
        });
        setIsTagModalOpen(true);
    };

    const handleEditLocationTagModal = (tag: GisLocationTag) => {
        setTagFormData({
            id: tag.id,
            title: tag.title,
            barangay_id: tag.barangay_id || (tag.barangay ? tag.barangay.id : null),
            barangay_name: tag.barangay_name || (tag.barangay ? tag.barangay.name : ''),
            category: tag.category,
            status: tag.status,
            latitude: tag.latitude,
            longitude: tag.longitude,
            color: tag.color || '#ef4444',
            description: tag.description || '',
            customFields: tag.customFields || tag.custom_fields || [],
        });
        setIsTagModalOpen(true);
    };

    const handleSaveTagForm = (e: React.FormEvent) => {
        e.preventDefault();
        const payload = {
            title: tagFormData.title,
            barangay_id: tagFormData.barangay_id,
            barangay_name: tagFormData.barangay_name,
            category: tagFormData.category,
            status: tagFormData.status,
            latitude: tagFormData.latitude,
            longitude: tagFormData.longitude,
            color: tagFormData.color,
            description: tagFormData.description,
            custom_fields: tagFormData.customFields ? tagFormData.customFields.filter((f) => f.label.trim() !== '') : [],
        };

        if (tagFormData.id && tagFormData.id !== 0) {
            router.put(`/gis-location-tags/${tagFormData.id}`, payload, {
                preserveScroll: true,
                onSuccess: () => {
                    setIsTagModalOpen(false);
                },
            });
        } else {
            router.post('/gis-location-tags', payload, {
                preserveScroll: true,
                onSuccess: () => {
                    setIsTagModalOpen(false);
                },
            });
        }
    };

    const handleUpdateTagMarkerPosition = (tag: GisLocationTag, newLat: number, newLng: number) => {
        router.put(
            `/gis-location-tags/${tag.id}`,
            {
                title: tag.title,
                barangay_id: tag.barangay_id,
                barangay_name: tag.barangay_name,
                category: tag.category,
                status: tag.status,
                latitude: newLat,
                longitude: newLng,
                color: tag.color,
                description: tag.description,
                custom_fields: tag.customFields || tag.custom_fields || [],
            },
            {
                preserveScroll: true,
            }
        );
    };

    const handleDeleteLocationTag = (tagId: number) => {
        if (confirm('Are you sure you want to remove this location pin tag?')) {
            router.delete(`/gis-location-tags/${tagId}`, { preserveScroll: true });
        }
    };

    const handleAddTagField = () => {
        setTagFormData((prev) => ({
            ...prev,
            customFields: [...(prev.customFields || []), { label: '', value: '' }],
        }));
    };

    const handleUpdateTagField = (index: number, key: 'label' | 'value', value: string) => {
        setTagFormData((prev) => {
            const updated = [...(prev.customFields || [])];
            updated[index] = { ...updated[index], [key]: value };
            return { ...prev, customFields: updated };
        });
    };

    const handleRemoveTagField = (index: number) => {
        setTagFormData((prev) => ({
            ...prev,
            customFields: (prev.customFields || []).filter((_, idx) => idx !== index),
        }));
    };

    const filteredLayers = gisLayers.filter((l) => {
        const matchesQuery =
            l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (l.description && l.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
            l.category.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = categoryFilter === 'All' || l.category === categoryFilter;
        return matchesQuery && matchesCategory;
    });

    const filteredTags = locationTags.filter((t) => {
        const bName = t.barangay_name || (t.barangay ? t.barangay.name : '');
        const matchesQuery =
            t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            bName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
            t.category.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesCategory = categoryFilter === 'All' || t.category === categoryFilter;
        const matchesBarangay = barangayFilter === 'All' || bName === barangayFilter;
        return matchesQuery && matchesCategory && matchesBarangay;
    });

    return (
        <AppShell title="Project Maps" breadcrumbs={['Home', 'Project Maps']}>
            <Head title="Interactive Project Maps" />

            <div className="space-y-4">
                {/* 100% Full Width Dynamic GIS Layer & Location Tag Manager */}
                <div
                    className={
                        isFullscreenMap
                            ? 'fixed inset-0 z-[5000] flex flex-col bg-white dark:bg-slate-900 p-4 shadow-2xl overflow-hidden'
                            : 'overflow-hidden rounded-2xl border border-brand-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs'
                    }
                >
                    {/* Map Header with Dynamic Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 p-4 sm:p-5">
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-base font-bold text-slate-950 dark:text-slate-50 flex items-center gap-2">
                                    <Map className="h-5 w-5 text-brand-600 dark:text-brand-400" />
                                    Talacogon LGU Interactive Project & Infrastructure GIS Map
                                </h3>
                                <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 dark:bg-brand-950 px-2.5 py-0.5 text-[11px] font-bold text-brand-900 dark:text-brand-300">
                                    <Database className="h-3 w-3 text-brand-700" />
                                    {gisLayers.length} Polygon Layers &bull; {locationTags.length} Tagged Pins
                                </span>
                            </div>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                Interactive GIS mapping engine with barangay location tagging, boundary shape editor, and dynamic GIS metadata layers.
                            </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <button
                                type="button"
                                onClick={handleStartTaggingLocationMode}
                                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-all ${isTaggingLocationMode ? 'bg-red-800 ring-2 ring-red-400 animate-pulse' : 'bg-red-600 hover:bg-red-700'
                                    }`}
                            >
                                <MapPin className="h-3.5 w-3.5" /> {isTaggingLocationMode ? 'Click Map to Drop Pin...' : 'Tag New Location Pin'}
                            </button>
                            <button
                                type="button"
                                onClick={() => handleOpenAddLayerModal()}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-brand-600 transition-all"
                            >
                                <Plus className="h-3.5 w-3.5" /> Add GIS Map Layer
                            </button>
                            <button
                                type="button"
                                onClick={() => setIsFullscreenMap(!isFullscreenMap)}
                                className="inline-flex items-center gap-1 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50"
                            >
                                {isFullscreenMap ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                                {isFullscreenMap ? 'Exit Fullscreen' : 'Fullscreen Map'}
                            </button>
                        </div>
                    </div>

                    {/* Filter & Base Map Toolbar Bar */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950 p-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                            <div className="relative min-w-[200px]">
                                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                                <input
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search layers, pins, barangays..."
                                    className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-8 pr-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                />
                            </div>

                            <select
                                value={categoryFilter}
                                onChange={(e) => setCategoryFilter(e.target.value)}
                                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                            >
                                <option value="All">All Categories ({categories.length})</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.name}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={barangayFilter}
                                onChange={(e) => setBarangayFilter(e.target.value)}
                                className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-brand-900 dark:text-brand-300 font-bold"
                            >
                                <option value="All">All Barangays (16)</option>
                                {barangays.map((b) => (
                                    <option key={b.id} value={b.name}>
                                        Brgy. {b.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="flex items-center gap-1 bg-white dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2">Base Map:</span>
                            <button
                                type="button"
                                onClick={() => setSelectedBaseLayer('satellite')}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${selectedBaseLayer === 'satellite' ? 'bg-brand-700 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                            >
                                <Globe className="h-3.5 w-3.5" /> Satellite
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedBaseLayer('terrain')}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${selectedBaseLayer === 'terrain' ? 'bg-brand-700 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                            >
                                <Mountain className="h-3.5 w-3.5" /> Terrain
                            </button>
                            <button
                                type="button"
                                onClick={() => setSelectedBaseLayer('streets')}
                                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${selectedBaseLayer === 'streets' ? 'bg-brand-700 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                                    }`}
                            >
                                <Map className="h-3.5 w-3.5" /> Streets
                            </button>
                        </div>
                    </div>

                    {/* Location Pin Tagging Active Banner */}
                    {isTaggingLocationMode && (
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-red-600 px-4 py-2 text-white shadow-md z-20">
                            <div className="flex items-center gap-2 text-xs font-bold animate-pulse">
                                <MapPin className="h-4 w-4" />
                                <span>📍 Location Pin Tagging Active: Click anywhere on the map canvas to drop a new location pin!</span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsTaggingLocationMode(false)}
                                className="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-white/10 px-3 py-0.5 text-xs font-bold text-white hover:bg-white/20"
                            >
                                <X className="h-3.5 w-3.5" /> Cancel Tagging
                            </button>
                        </div>
                    )}

                    {/* Interactive Shape Reshaper Bar */}
                    {editingLayer && (
                        <div className="flex flex-wrap items-center justify-between gap-2 bg-amber-500 px-4 py-2 text-white shadow-md z-20">
                            <div className="flex items-center gap-2 text-xs font-bold">
                                <Edit3 className="h-4 w-4" />
                                <span>Visual Shape Reshaper: Editing "{editingLayer.name}" Boundary ({editableCoordinates.length} Points)</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setClickMode('add-point')}
                                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition-all ${clickMode === 'add-point' ? 'bg-white text-amber-900 shadow-2xs' : 'bg-amber-600 text-white hover:bg-amber-700'
                                        }`}
                                >
                                    <Plus className="h-3 w-3" /> Add Point
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setClickMode('relocate-shape')}
                                    className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition-all ${clickMode === 'relocate-shape' ? 'bg-white text-amber-900 shadow-2xs' : 'bg-amber-600 text-white hover:bg-amber-700'
                                        }`}
                                >
                                    <Crosshair className="h-3 w-3" /> Move Shape
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setEditingLayer(null)}
                                    className="inline-flex items-center gap-1 rounded-lg border border-white/30 bg-white/10 px-2 py-0.5 text-xs font-semibold text-white hover:bg-white/20"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveVisualEdit}
                                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-0.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                                >
                                    <Save className="h-3.5 w-3.5" /> Save Shape
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Map Canvas */}
                    <div className={isFullscreenMap ? 'flex-1 pt-3' : 'p-4 sm:p-5'}>
                        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 h-full">
                            <div className={isFullscreenMap ? 'relative h-full w-full' : 'relative h-[680px] w-full'}>
                                <MapContainer center={talacogonCenter} zoom={13} className="h-full w-full" dragging={false} scrollWheelZoom={false}>
                                    <MapCtrlInteractHandler />
                                    <MapAutoFitter locationTags={locationTags} />
                                    <MapFlyTo targetCenter={flyToCenter} />
                                    <MapResizeHandler isFullscreen={isFullscreenMap} />
                                    <MapClickHandler
                                        isEditing={!!editingLayer}
                                        clickMode={clickMode}
                                        isTaggingLocationMode={isTaggingLocationMode}
                                        onAddPoint={handleAddPointOnMap}
                                        onMoveShapeToClick={handleRelocateShapeToLocation}
                                        onDropLocationTag={handleDropLocationTagOnMap}
                                        onMapCenterChange={(lat, lng) => setCurrentMapCenter([lat, lng])}
                                    />

                                    {/* Single Active Base Map Tile Layer */}
                                    {selectedBaseLayer === 'satellite' && (
                                        <>
                                            <TileLayer key="sat-base" attribution='&copy; <a href="https://www.esri.com/">Esri</a>' url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}" />
                                            <TileLayer key="sat-labels" url="https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}" />
                                        </>
                                    )}
                                    {selectedBaseLayer === 'terrain' && (
                                        <TileLayer key="terrain-base" attribution='&copy; <a href="https://www.esri.com/">Esri</a>' url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}" />
                                    )}
                                    {selectedBaseLayer === 'streets' && (
                                        <TileLayer key="streets-base" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                                    )}

                                    {/* Render GIS Polygon Layers */}
                                    {filteredLayers.map((layer) => {
                                        if (!layer.visible) return null;
                                        const isSelected = selectedLayer?.id === layer.id;
                                        const isHovered = hoveredLayerId === layer.id;
                                        const isCurrentlyEditing = editingLayer?.id === layer.id;
                                        const activeCoords = isCurrentlyEditing ? editableCoordinates : layer.coordinates;

                                        return (
                                            <Polygon
                                                key={`layer-${layer.id}`}
                                                positions={activeCoords}
                                                pathOptions={{
                                                    color: isCurrentlyEditing ? '#f59e0b' : isHovered || isSelected ? '#090d16' : layer.borderColor || layer.color,
                                                    weight: isCurrentlyEditing ? 4 : isHovered || isSelected ? 3.5 : 2.5,
                                                    fillColor: layer.color,
                                                    fillOpacity: isCurrentlyEditing ? 0.8 : isHovered ? 0.75 : isSelected ? 0.65 : 0.45,
                                                }}
                                                eventHandlers={{
                                                    click: () => { setSelectedLayer(layer); },
                                                    mouseover: () => setHoveredLayerId(layer.id),
                                                    mouseout: () => setHoveredLayerId(null),
                                                }}
                                            >
                                                {!editingLayer && (
                                                    <Tooltip sticky direction="top" opacity={0.95} className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xl min-w-[200px]">
                                                        <div className="space-y-1 font-sans text-slate-800">
                                                            <div className="flex items-center gap-1.5 font-bold text-slate-950 text-xs">
                                                                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: layer.color }} />
                                                                {layer.name}
                                                            </div>
                                                            {layer.description && <p className="text-[11px] text-slate-600 line-clamp-2">{layer.description}</p>}
                                                        </div>
                                                    </Tooltip>
                                                )}

                                                {!editingLayer && (
                                                    <Popup minWidth={320} maxWidth={380}>
                                                        <div className="space-y-3 font-sans text-slate-800">
                                                            <div className="border-b border-slate-200 pb-2">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: layer.color }} />
                                                                        <h4 className="text-base font-bold text-slate-950">{layer.name}</h4>
                                                                    </div>
                                                                    <span className="rounded-md bg-brand-50 border border-brand-200 px-2 py-0.5 text-[11px] font-bold text-brand-900">
                                                                        {layer.category}
                                                                    </span>
                                                                </div>
                                                                {layer.description && <p className="mt-1 text-xs text-slate-600 leading-relaxed">{layer.description}</p>}
                                                            </div>

                                                            {layer.customFields && layer.customFields.length > 0 && (
                                                                <div className="space-y-1.5">
                                                                    <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1">
                                                                        <Info className="h-3.5 w-3.5 text-brand-600" /> Layer Information Details
                                                                    </p>
                                                                    <div className="grid gap-1.5 text-xs max-h-40 overflow-y-auto pr-1">
                                                                        {layer.customFields.map((field, idx) => (
                                                                            <div key={idx} className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-2 border border-slate-100">
                                                                                <span className="font-semibold text-slate-700 text-[11px]">{field.label}:</span>
                                                                                <span className="font-bold text-slate-950 text-right text-[11px]">{field.value}</span>
                                                                            </div>
                                                                        ))}
                                                                    </div>
                                                                </div>
                                                            )}

                                                            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                                                                <button type="button" onClick={() => handleOpenAddLayerModal(layer)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950">
                                                                    <Edit3 className="h-3.5 w-3.5" /> Edit Layer Details
                                                                </button>
                                                                <button type="button" onClick={() => handleStartVisualEdit(layer)} className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-white shadow-xs hover:bg-amber-700">
                                                                    <Move className="h-3.5 w-3.5" /> Reshape Boundary
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </Popup>
                                                )}
                                            </Polygon>
                                        );
                                    })}

                                    {/* Render Location Tag Pins */}
                                    {filteredTags.map((tag) => {
                                        const fields = tag.customFields || tag.custom_fields || [];
                                        const bName = tag.barangay_name || (tag.barangay ? tag.barangay.name : null);

                                        return (
                                            <Marker
                                                key={`tag-${tag.id}`}
                                                position={[tag.latitude, tag.longitude]}
                                                draggable={true}
                                                icon={createLocationTagIcon(tag.color)}
                                                eventHandlers={{
                                                    click: () => { handleEditLocationTagModal(tag); },
                                                    dragend: (e) => {
                                                        const lat = e.target.getLatLng().lat;
                                                        const lng = e.target.getLatLng().lng;
                                                        handleUpdateTagMarkerPosition(tag, lat, lng);
                                                    },
                                                }}
                                            >
                                                <Tooltip direction="top" offset={[0, -32]} opacity={1} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl min-w-[280px] max-w-[360px] whitespace-normal">
                                                    <div className="space-y-2.5 font-sans text-slate-800">
                                                        <div className="border-b border-slate-200 pb-2">
                                                            <div className="flex items-center justify-between gap-2">
                                                                <div className="flex items-center gap-1.5 min-w-0">
                                                                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
                                                                    <h4 className="text-xs font-bold text-slate-950 leading-snug whitespace-normal break-words">{tag.title}</h4>
                                                                </div>
                                                                <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${tag.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : tag.status === 'Under Construction' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
                                                                    }`}>
                                                                    {tag.status}
                                                                </span>
                                                            </div>

                                                            <div className="mt-1 flex items-center justify-between text-[10px]">
                                                                <span className="font-semibold text-slate-600">{tag.category}</span>
                                                                {bName && (
                                                                    <span className="font-bold text-brand-800 bg-brand-50 border border-brand-200 px-1.5 py-0.2 rounded">
                                                                        Brgy. {bName}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {tag.description && (
                                                                <div className="mt-2 rounded-lg bg-slate-50 p-2 border border-slate-100">
                                                                    <p className="text-[10px] font-bold text-slate-800 uppercase tracking-wider mb-0.5">Description:</p>
                                                                    <p className="text-[11px] text-slate-700 leading-relaxed font-normal whitespace-normal break-words">
                                                                        {tag.description}
                                                                    </p>
                                                                </div>
                                                            )}
                                                        </div>

                                                        {fields.length > 0 && (
                                                            <div className="space-y-1">
                                                                <p className="text-[10px] font-bold text-slate-900 flex items-center gap-1">
                                                                    <Info className="h-3 w-3 text-red-600" /> Tag Details
                                                                </p>
                                                                <div className="grid gap-1 text-[10px]">
                                                                    {fields.map((field, idx) => (
                                                                        <div key={idx} className="flex items-center justify-between gap-2 rounded-md bg-slate-50 p-1 border border-slate-100">
                                                                            <span className="font-semibold text-slate-700">{field.label}:</span>
                                                                            <span className="font-bold text-slate-950 text-right">{field.value}</span>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}

                                                        <div className="rounded-md bg-slate-50 p-1 text-[9px] text-slate-500 font-mono flex items-center justify-between">
                                                            <span>Lat: {tag.latitude}</span>
                                                            <span>Lng: {tag.longitude}</span>
                                                        </div>
                                                    </div>
                                                </Tooltip>
                                            </Marker>
                                        );
                                    })}
                                </MapContainer>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Layer & Pin Catalog Cards */}
                <div className="rounded-2xl border border-brand-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                        <div className="flex items-center gap-3">
                            <button
                                type="button"
                                onClick={() => setActiveTab('layers')}
                                className={`text-sm font-bold pb-1 transition-all border-b-2 ${activeTab === 'layers' ? 'border-brand-700 text-brand-900 dark:text-brand-300' : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                            >
                                Polygon Layers ({gisLayers.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab('tags')}
                                className={`text-sm font-bold pb-1 transition-all border-b-2 flex items-center gap-1.5 ${activeTab === 'tags' ? 'border-red-600 text-red-900 dark:text-red-400' : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                            >
                                📍 Location Tags ({locationTags.length})
                            </button>
                        </div>
                    </div>

                    {activeTab === 'layers' && (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredLayers.map((layer) => {
                                const isEditingThis = editingLayer?.id === layer.id;
                                const isSelected = selectedLayer?.id === layer.id;

                                return (
                                    <div
                                        key={layer.id}
                                        className={`group relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${isEditingThis
                                                ? 'border-amber-500 bg-amber-50/60 dark:bg-amber-950/30'
                                                : isSelected
                                                    ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/30'
                                                    : layer.visible
                                                        ? 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 hover:bg-white dark:hover:bg-slate-900'
                                                        : 'border-slate-200 dark:border-slate-800 bg-slate-100/60 opacity-60'
                                            }`}
                                    >
                                        <div>
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: layer.color }} />
                                                    <h4 className="text-xs font-bold text-slate-950 dark:text-slate-100">{layer.name}</h4>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleVisibility(layer)}
                                                    className={`shrink-0 rounded-lg p-1 transition-colors ${layer.visible ? 'text-brand-700 bg-brand-50 hover:bg-brand-100' : 'text-slate-400 bg-slate-200/60 hover:text-slate-700'
                                                        }`}
                                                >
                                                    {layer.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                                </button>
                                            </div>
                                            {layer.description && <p className="mt-1 text-[11px] text-slate-600 dark:text-slate-400 leading-snug line-clamp-2">{layer.description}</p>}
                                        </div>

                                        <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800 pt-2 text-[10px]">
                                            <span className="font-semibold text-slate-500">{layer.category}</span>
                                            <div className="flex items-center gap-1">
                                                <button type="button" onClick={() => setFlyToCenter(layer.center)} className="p-1 text-slate-500 hover:text-brand-700" title="Focus Map">
                                                    <Crosshair className="h-3.5 w-3.5" />
                                                </button>
                                                <button type="button" onClick={() => handleOpenAddLayerModal(layer)} className="p-1 text-slate-500 hover:text-slate-900" title="Edit Layer">
                                                    <Edit3 className="h-3.5 w-3.5" />
                                                </button>
                                                <button type="button" onClick={() => handleDeleteLayer(layer.id)} className="p-1 text-red-500 hover:text-red-700" title="Delete Layer">
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {activeTab === 'tags' && (
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                            {filteredTags.map((tag) => {
                                const bName = tag.barangay_name || (tag.barangay ? tag.barangay.name : null);

                                return (
                                    <div key={tag.id} className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950 p-3.5 text-left space-y-2 hover:bg-white dark:hover:bg-slate-900 transition-all">
                                        <div className="flex items-start justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
                                                <h4 className="text-xs font-bold text-slate-950 dark:text-slate-100">{tag.title}</h4>
                                            </div>
                                            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[9px] font-bold text-slate-700 dark:text-slate-300">
                                                {tag.status}
                                            </span>
                                        </div>

                                        {bName && (
                                            <span className="inline-block text-[10px] font-bold text-brand-800 bg-brand-50 dark:bg-brand-950 px-1.5 py-0.5 rounded border border-brand-200 dark:border-brand-800">
                                                Brgy. {bName}
                                            </span>
                                        )}

                                        {tag.description && <p className="text-[11px] text-slate-600 dark:text-slate-400 line-clamp-2">{tag.description}</p>}

                                        <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-slate-800 pt-2 text-[10px]">
                                            <span className="font-semibold text-slate-500">{tag.category}</span>
                                            <div className="flex items-center gap-1">
                                                <button type="button" onClick={() => setFlyToCenter([tag.latitude, tag.longitude])} className="p-1 text-slate-500 hover:text-brand-700" title="Focus Pin">
                                                    <Crosshair className="h-3.5 w-3.5" />
                                                </button>
                                                <button type="button" onClick={() => handleEditLocationTagModal(tag)} className="p-1 text-slate-500 hover:text-slate-900" title="Edit Tag">
                                                    <Edit3 className="h-3.5 w-3.5" />
                                                </button>
                                                <button type="button" onClick={() => handleDeleteLocationTag(tag.id)} className="p-1 text-red-500 hover:text-red-700" title="Delete Tag">
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal 1: Tag New Location Pin */}
            {isTagModalOpen && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 my-auto max-h-[90vh]">
                        <form onSubmit={handleSaveTagForm}>
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-red-50 dark:bg-slate-800 px-5 py-3.5">
                                <div className="flex items-center gap-2">
                                    <MapPin className="h-4 w-4 text-red-600" />
                                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                                        {tagFormData.id ? 'Edit Location Tag Details' : '📍 Tag Location Pin in Database'}
                                    </h3>
                                </div>
                                <button type="button" onClick={() => setIsTagModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700">
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-slate-900 dark:text-slate-100">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                        Location Tag Title / Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={tagFormData.title}
                                        onChange={(e) => setTagFormData({ ...tagFormData, title: e.target.value })}
                                        placeholder="e.g. Sabang Gibong Flood Evacuation Center"
                                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                        Barangay Location <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={tagFormData.barangay_id || ''}
                                        onChange={(e) => {
                                            const selectedB = barangays.find((b) => String(b.id) === e.target.value);
                                            setTagFormData({
                                                ...tagFormData,
                                                barangay_id: e.target.value ? Number(e.target.value) : null,
                                                barangay_name: selectedB ? selectedB.name : '',
                                            });
                                        }}
                                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500 font-semibold"
                                    >
                                        <option value="">Select Barangay (16 available)</option>
                                        {barangays.map((b) => (
                                            <option key={b.id} value={b.id}>
                                                Brgy. {b.name} (Pop: {b.population_2020.toLocaleString()})
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                            Latitude <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="number"
                                            step="any"
                                            required
                                            value={tagFormData.latitude}
                                            onChange={(e) => setTagFormData({ ...tagFormData, latitude: parseFloat(e.target.value) || 0 })}
                                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                                            Longitude <span className="text-red-500">*</span>
                                        </label>
                                        <input
                                            type="number"
                                            step="any"
                                            required
                                            value={tagFormData.longitude}
                                            onChange={(e) => setTagFormData({ ...tagFormData, longitude: parseFloat(e.target.value) || 0 })}
                                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
                                        <select
                                            value={tagFormData.category}
                                            onChange={(e) => setTagFormData({ ...tagFormData, category: e.target.value })}
                                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        >
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.name}>
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
                                        <select
                                            value={tagFormData.status}
                                            onChange={(e) => setTagFormData({ ...tagFormData, status: e.target.value })}
                                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        >
                                            {statuses.map((st) => (
                                                <option key={st.id} value={st.name}>
                                                    {st.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Tag Description (Full Text)</label>
                                    <textarea
                                        rows={3}
                                        value={tagFormData.description || ''}
                                        onChange={(e) => setTagFormData({ ...tagFormData, description: e.target.value })}
                                        placeholder="Detailed description of the location pin tag..."
                                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                    />
                                </div>

                                {/* Dynamic Metadata / Detail Fields Section */}
                                <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
                                    <div className="flex items-center justify-between">
                                        <label className="block text-xs font-bold text-slate-900 dark:text-slate-100">
                                            Dynamic Pin Details & Custom Metadata
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleAddTagField}
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 dark:text-red-400 hover:text-red-700"
                                        >
                                            <Plus className="h-3 w-3" /> Add Detail Field
                                        </button>
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                        Add custom key-value details (e.g. Inspector, Priority, Contact Person, Project Budget).
                                    </p>

                                    {tagFormData.customFields && tagFormData.customFields.length > 0 ? (
                                        <div className="space-y-2">
                                            {tagFormData.customFields.map((field, fIdx) => (
                                                <div key={fIdx} className="flex items-center gap-2">
                                                    <input
                                                        type="text"
                                                        value={field.label}
                                                        onChange={(e) => handleUpdateTagField(fIdx, 'label', e.target.value)}
                                                        placeholder="Field Label (e.g. Inspector)"
                                                        className="w-1/2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={field.value}
                                                        onChange={(e) => handleUpdateTagField(fIdx, 'value', e.target.value)}
                                                        placeholder="Field Value (e.g. Engr. Santos)"
                                                        className="w-1/2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRemoveTagField(fIdx)}
                                                        className="p-1.5 text-red-500 hover:text-red-700 rounded-lg hover:bg-red-50 dark:hover:bg-slate-800"
                                                        title="Remove Field"
                                                    >
                                                        <Trash2 className="h-3.5 w-3.5" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-400 italic">No custom detail fields added yet.</p>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-5 py-3">
                                <button type="button" onClick={() => setIsTagModalOpen(false)} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100">
                                    Cancel
                                </button>
                                <button type="submit" className="rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-red-700">
                                    Save Location Pin Tag
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal 2: Add/Edit GIS Polygon Layer */}
            {isAddLayerModalOpen && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 my-auto max-h-[90vh]">
                        <form onSubmit={handleSaveLayerForm}>
                            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-brand-50 dark:bg-slate-800 px-5 py-3.5">
                                <div className="flex items-center gap-2">
                                    <Layers className="h-4 w-4 text-brand-800" />
                                    <h3 className="font-bold text-slate-900 dark:text-slate-100 text-sm">
                                        {layerFormData.id ? 'Edit GIS Polygon Layer' : 'Add New GIS Polygon Layer'}
                                    </h3>
                                </div>
                                <button type="button" onClick={() => setIsAddLayerModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700">
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto text-slate-900 dark:text-slate-100">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Layer Name *</label>
                                    <input
                                        type="text"
                                        required
                                        value={layerFormData.name}
                                        onChange={(e) => setLayerFormData({ ...layerFormData, name: e.target.value })}
                                        placeholder="e.g. Sabang Flood Basin Zone A"
                                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Category</label>
                                        <select
                                            value={layerFormData.category}
                                            onChange={(e) => setLayerFormData({ ...layerFormData, category: e.target.value })}
                                            className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                        >
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.name}>
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Polygon Fill Color</label>
                                        <input
                                            type="color"
                                            value={layerFormData.color}
                                            onChange={(e) => setLayerFormData({ ...layerFormData, color: e.target.value, borderColor: e.target.value })}
                                            className="h-8 w-full cursor-pointer rounded-lg border border-slate-300 p-0.5 bg-white"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Description</label>
                                    <textarea
                                        rows={3}
                                        value={layerFormData.description}
                                        onChange={(e) => setLayerFormData({ ...layerFormData, description: e.target.value })}
                                        placeholder="Polygon boundary details and notes..."
                                        className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-5 py-3">
                                <button type="button" onClick={() => setIsAddLayerModalOpen(false)} className="rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100">
                                    Cancel
                                </button>
                                <button type="submit" className="rounded-xl bg-brand-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-brand-600">
                                    Save GIS Layer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppShell>
    );
}
