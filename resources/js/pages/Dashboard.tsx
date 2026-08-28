import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { AppShell } from '@/components/app-shell';
import { LayersControl, MapContainer, Marker, Polygon, Popup, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { DynamicGISLayer, LayerCategory, MetadataField } from '@/data/dynamic-layers';
import {
    Activity,
    ArrowUpRight,
    BarChart3,
    Building2,
    CalendarDays,
    ChevronDown,
    ChevronUp,
    Circle,
    ClipboardList,
    Crosshair,
    Database,
    Edit3,
    Eye,
    EyeOff,
    FileText,
    FolderKanban,
    Globe,
    HardHat,
    Info,
    Layers,
    LineChart,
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
    color?: string;
    description?: string;
}

export interface LibStatus {
    id: number;
    name: string;
    color?: string;
    description?: string;
}

export interface LibBarangayItem {
    id: number;
    name: string;
    population_2020: number;
    classification: string;
    color?: string;
}

export interface GisLocationTag {
    id: number | string;
    title: string;
    barangay_id?: number | string | null;
    barangay_name?: string | null;
    category: string;
    status: string;
    latitude: number;
    longitude: number;
    icon_type: string;
    color: string;
    description?: string;
    customFields?: MetadataField[];
    custom_fields?: MetadataField[];
    barangay?: LibBarangayItem;
}

const kpis = [
    { label: 'Active Projects', value: '18', icon: FolderKanban, tone: 'text-brand-800' },
    { label: 'Completed Projects', value: '42', icon: ClipboardList, tone: 'text-forest-600' },
    { label: 'Projects at Risk', value: '4', icon: TriangleAlert, tone: 'text-amber-700' },
    { label: 'Total Contract Value', value: 'PHP 184.2M', icon: BarChart3, tone: 'text-stone-900' },
    { label: 'Current Project Cost', value: 'PHP 97.6M', icon: LineChart, tone: 'text-brand-700' },
    { label: 'Budget Utilization', value: '72%', icon: Activity, tone: 'text-forest-500' },
    { label: 'Pending Approvals', value: '11', icon: CalendarDays, tone: 'text-amber-700' },
    { label: 'Outstanding Documents', value: '36', icon: FileText, tone: 'text-slate-700' },
];

const chartCards = [
    'Project progress',
    'Budget vs actual',
    'Cost distribution',
    'Monthly project spending',
    'Project status',
    'Work completion',
    'Resource utilization',
    'Equipment utilization',
];

const talacogonCenter: [number, number] = [8.4488, 125.7869];

type BaseLayerType = 'satellite' | 'terrain' | 'streets';

// Helper to sort polygon vertices clockwise around center so lines NEVER criss-cross
const sortVerticesClockwise = (points: [number, number][]): [number, number][] => {
    if (points.length < 3) return points;
    const centerLat = points.reduce((sum, pt) => sum + pt[0], 0) / points.length;
    const centerLng = points.reduce((sum, pt) => sum + pt[1], 0) / points.length;

    return [...points].sort((a, b) => {
        const angleA = Math.atan2(a[0] - centerLat, a[1] - centerLng);
        const angleB = Math.atan2(b[0] - centerLat, b[1] - centerLng);
        return angleA - angleB;
    });
};

// Polygon Vertex drag handle icon
const createVertexIcon = (index: number, color: string) =>
    L.divIcon({
        className: 'custom-vertex-handle',
        html: `<div style="
            background-color: ${color};
            border: 2.5px solid #ffffff;
            box-shadow: 0 3px 8px rgba(0,0,0,0.4);
            width: 22px;
            height: 22px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            font-size: 11px;
            font-weight: 800;
            cursor: grab;
            user-select: none;
        ">${index + 1}</div>`,
        iconSize: [22, 22],
        iconAnchor: [11, 11],
    });

// Polygon Central move handle to drag the ENTIRE shape smoothly
const createCenterMoveIcon = (color: string) =>
    L.divIcon({
        className: 'custom-center-move-handle',
        html: `<div style="
            background-color: #090d16;
            border: 3px solid ${color};
            box-shadow: 0 4px 16px rgba(0,0,0,0.6);
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #ffffff;
            font-size: 14px;
            font-weight: 900;
            cursor: move;
            user-select: none;
        ">✥</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });

// Custom Location Tag Pin Marker Icon
const createLocationTagIcon = (color: string) =>
    L.divIcon({
        className: 'custom-location-tag-marker',
        html: `<div style="
            background-color: ${color};
            border: 2.5px solid #ffffff;
            box-shadow: 0 4px 12px rgba(0,0,0,0.45);
            width: 30px;
            height: 30px;
            border-radius: 50% 50% 50% 0;
            transform: rotate(-45deg);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
        ">
            <div style="transform: rotate(45deg); color: #ffffff; font-size: 13px; font-weight: 900;">📍</div>
        </div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 30],
        popupAnchor: [0, -30],
    });

// Clean polygon shape generators
const generateBoxShape = (center: [number, number], radius = 0.008): [number, number][] => {
    const raw: [number, number][] = [
        [center[0] - radius, center[1] - radius],
        [center[0] + radius, center[1] - radius],
        [center[0] + radius, center[1] + radius],
        [center[0] - radius, center[1] + radius],
    ];
    return sortVerticesClockwise(raw);
};

const generateCircleShape = (center: [number, number], radius = 0.01, points = 8): [number, number][] => {
    const coords: [number, number][] = [];
    for (let i = 0; i < points; i++) {
        const angle = (i * 2 * Math.PI) / points;
        coords.push([
            center[0] + radius * Math.sin(angle),
            center[1] + radius * Math.cos(angle),
        ]);
    }
    return sortVerticesClockwise(coords);
};

const generateTriangleShape = (center: [number, number], radius = 0.01): [number, number][] => {
    const raw: [number, number][] = [
        [center[0] + radius, center[1]],
        [center[0] - radius, center[1] - radius * 0.866],
        [center[0] - radius, center[1] + radius * 0.866],
    ];
    return sortVerticesClockwise(raw);
};

function MapFlyTo({ targetCenter }: { targetCenter: [number, number] | null }) {
    const map = useMap();
    useEffect(() => {
        if (targetCenter) {
            map.flyTo(targetCenter, 14, { duration: 1.0 });
        }
    }, [targetCenter, map]);
    return null;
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
            className={`absolute top-4 left-1/2 -translate-x-1/2 z-[4000] pointer-events-none transition-all duration-300 ${
                showCtrlHint ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
            }`}
        >
            <div className="rounded-xl bg-slate-950/90 text-white text-xs font-bold px-3.5 py-2 shadow-2xl border border-white/20 backdrop-blur-md flex items-center gap-2">
                <span className="rounded bg-brand-500 px-1.5 py-0.5 text-[10px] text-white font-mono">Ctrl</span>
                <span>Hold Ctrl to drag map or scroll-zoom</span>
            </div>
        </div>
    );
}

function MapClickHandler({
    isEditing,
    clickMode,
    onAddPoint,
    onMoveShapeToClick,
    onDropLocationTag,
    onMapCenterChange,
}: {
    isEditing: boolean;
    clickMode: 'add-point' | 'relocate-shape' | 'tag-location';
    onAddPoint: (lat: number, lng: number) => void;
    onMoveShapeToClick: (lat: number, lng: number) => void;
    onDropLocationTag: (lat: number, lng: number) => void;
    onMapCenterChange: (lat: number, lng: number) => void;
}) {
    const map = useMapEvents({
        click(e) {
            if (clickMode === 'tag-location') {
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

interface DashboardProps {
    initialLayers?: DynamicGISLayer[];
    initialLocationTags?: GisLocationTag[];
    categories?: LibCategory[];
    statuses?: LibStatus[];
    barangays?: LibBarangayItem[];
}

export default function Dashboard({
    initialLayers = [],
    initialLocationTags = [],
    categories = [],
    statuses = [],
    barangays = [],
}: DashboardProps) {
    const [selectedBaseLayer, setSelectedBaseLayer] = useState<BaseLayerType>('satellite');
    const [hoveredLayerId, setHoveredLayerId] = useState<string | number | null>(null);
    const [selectedLayer, setSelectedLayer] = useState<DynamicGISLayer | null>(null);
    const [selectedTag, setSelectedTag] = useState<GisLocationTag | null>(null);
    const [flyToCenter, setFlyToCenter] = useState<[number, number] | null>(null);
    const [currentMapCenter, setCurrentMapCenter] = useState<[number, number]>(talacogonCenter);
    const [searchQuery, setSearchQuery] = useState<string>('');
    const [categoryFilter, setCategoryFilter] = useState<string>('All');
    const [barangayFilter, setBarangayFilter] = useState<string>('All');
    const [isFullscreenMap, setIsFullscreenMap] = useState<boolean>(false);
    const [activeTab, setActiveTab] = useState<'layers' | 'tags'>('layers');
    const [isKpiExpanded, setIsKpiExpanded] = useState<boolean>(false);

    // Database GIS Layers
    const [gisLayers, setGisLayers] = useState<DynamicGISLayer[]>(initialLayers);

    // Database Location Tags
    const [locationTags, setLocationTags] = useState<GisLocationTag[]>(initialLocationTags);

    useEffect(() => {
        setGisLayers(initialLayers);
    }, [initialLayers]);

    useEffect(() => {
        setLocationTags(initialLocationTags);
    }, [initialLocationTags]);

    // Visual Drag-and-Drop Polygon Editor State
    const [editingLayer, setEditingLayer] = useState<DynamicGISLayer | null>(null);
    const [editableCoordinates, setEditableCoordinates] = useState<[number, number][]>([]);
    const [clickMode, setClickMode] = useState<'add-point' | 'relocate-shape' | 'tag-location'>('relocate-shape');

    // Smooth Entire Shape Dragging State
    const [dragBaseCenter, setDragBaseCenter] = useState<[number, number] | null>(null);
    const [dragBaseCoordinates, setDragBaseCoordinates] = useState<[number, number][] | null>(null);

    // Modal State: "Add New Polygon Layer"
    const [isAddLayerModalOpen, setIsAddLayerModalOpen] = useState<boolean>(false);
    const [layerFormData, setLayerFormData] = useState<{
        id?: string | number;
        name: string;
        category: LayerCategory;
        color: string;
        borderColor: string;
        description: string;
        customFields: MetadataField[];
    }>({
        name: '',
        category: 'Barangay Boundary',
        color: '#2563eb',
        borderColor: '#1d4ed8',
        description: '',
        customFields: [{ label: 'Barangay Captain / Head', value: '' }],
    });

    // Modal State: "Add/Edit Location Tag Pin" (Saves in separate database table)
    const [isTagModalOpen, setIsTagModalOpen] = useState<boolean>(false);
    const [tagFormData, setTagFormData] = useState<{
        id?: string | number;
        title: string;
        barangay_id: string | number;
        barangay_name: string;
        category: string;
        status: string;
        latitude: number;
        longitude: number;
        color: string;
        description: string;
        customFields: MetadataField[];
    }>({
        title: '',
        barangay_id: '',
        barangay_name: '',
        category: categories.length > 0 ? categories[0].name : 'Public Facility',
        status: statuses.length > 0 ? statuses[0].name : 'Active',
        latitude: talacogonCenter[0],
        longitude: talacogonCenter[1],
        color: '#ef4444',
        description: '',
        customFields: [{ label: 'Engineer in Charge', value: '' }],
    });

    // Compute polygon centroid for central Move handle
    const shapeCentroid: [number, number] = editableCoordinates.length > 0
        ? [
              editableCoordinates.reduce((sum, pt) => sum + pt[0], 0) / editableCoordinates.length,
              editableCoordinates.reduce((sum, pt) => sum + pt[1], 0) / editableCoordinates.length,
          ]
        : talacogonCenter;

    // ESC key listener
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                if (editingLayer) {
                    setEditingLayer(null);
                } else if (isFullscreenMap) {
                    setIsFullscreenMap(false);
                } else if (isAddLayerModalOpen) {
                    setIsAddLayerModalOpen(false);
                } else if (isTagModalOpen) {
                    setIsTagModalOpen(false);
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isFullscreenMap, editingLayer, isAddLayerModalOpen, isTagModalOpen]);

    // Layer Visibility Toggle
    const handleToggleVisibility = (layer: DynamicGISLayer) => {
        router.patch(`/gis-map-layers/${layer.id}/toggle`, {}, {
            preserveScroll: true,
            preserveState: true,
        });
    };

    // Start Visual Polygon Editing
    const handleStartVisualEdit = (layer: DynamicGISLayer) => {
        setEditingLayer(layer);
        setEditableCoordinates(sortVerticesClockwise([...layer.coordinates]));
        setFlyToCenter(layer.center || talacogonCenter);
    };

    const handleSaveVisualEdit = () => {
        if (!editingLayer) return;
        if (editableCoordinates.length < 3) {
            alert('A polygon layer requires at least 3 boundary vertices.');
            return;
        }

        const sorted = sortVerticesClockwise(editableCoordinates);
        const sumLat = sorted.reduce((sum, pt) => sum + pt[0], 0);
        const sumLng = sorted.reduce((sum, pt) => sum + pt[1], 0);
        const newCenter: [number, number] = [sumLat / sorted.length, sumLng / sorted.length];

        router.put(
            `/gis-map-layers/${editingLayer.id}`,
            {
                coordinates: sorted,
                center: newCenter,
            },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingLayer(null);
                },
            }
        );
    };

    // Relocate Entire Polygon Shape to New Clicked Location Instantly
    const handleRelocateShapeToLocation = (targetLat: number, targetLng: number) => {
        if (!editingLayer || editableCoordinates.length === 0) return;
        const oldCentroid = shapeCentroid;
        const dLat = targetLat - oldCentroid[0];
        const dLng = targetLng - oldCentroid[1];

        const relocated = editableCoordinates.map(([lat, lng]) => [lat + dLat, lng + dLng] as [number, number]);
        setEditableCoordinates(relocated);
    };

    // Open Location Tag Modal on Map Click
    const handleDropLocationTagOnMap = (lat: number, lng: number) => {
        const defaultB = barangays.length > 0 ? barangays[0] : null;
        setTagFormData({
            title: '',
            barangay_id: defaultB ? defaultB.id : '',
            barangay_name: defaultB ? defaultB.name : '',
            category: categories.length > 0 ? categories[0].name : 'Infrastructure Site',
            status: statuses.length > 0 ? statuses[0].name : 'Active',
            latitude: Number(lat.toFixed(6)),
            longitude: Number(lng.toFixed(6)),
            color: '#ef4444',
            description: '',
            customFields: [
                { label: 'Engineer / Official In-Charge', value: '' },
                { label: 'Budget / Cost', value: '' },
            ],
        });
        setIsTagModalOpen(true);
    };

    const handleAddPointOnMap = (lat: number, lng: number) => {
        if (!editingLayer) return;
        const next = [...editableCoordinates, [lat, lng] as [number, number]];
        setEditableCoordinates(sortVerticesClockwise(next));
    };

    const handleRemovePoint = (index: number) => {
        if (editableCoordinates.length <= 3) {
            alert('A polygon boundary requires at least 3 points.');
            return;
        }
        const remaining = editableCoordinates.filter((_, idx) => idx !== index);
        setEditableCoordinates(sortVerticesClockwise(remaining));
    };

    // Quick Shape Preset Tools
    const handleApplyShapePreset = (preset: 'box' | 'circle' | 'triangle' | 'untangle') => {
        if (!editingLayer) return;
        const targetCenter = currentMapCenter || talacogonCenter;

        if (preset === 'box') {
            setEditableCoordinates(generateBoxShape(targetCenter));
        } else if (preset === 'circle') {
            setEditableCoordinates(generateCircleShape(targetCenter));
        } else if (preset === 'triangle') {
            setEditableCoordinates(generateTriangleShape(targetCenter));
        } else if (preset === 'untangle') {
            setEditableCoordinates(sortVerticesClockwise(editableCoordinates));
        }
    };

    // Save Location Tag Pin in `gis_location_tags` Separate Database Table
    const handleSaveTagForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (!tagFormData.title.trim()) {
            alert('Please enter a location tag title.');
            return;
        }

        const selectedB = barangays.find((b) => String(b.id) === String(tagFormData.barangay_id));

        if (tagFormData.id) {
            // Update existing Location Tag in database
            router.put(
                `/gis-location-tags/${tagFormData.id}`,
                {
                    title: tagFormData.title,
                    barangay_id: tagFormData.barangay_id || null,
                    barangay_name: selectedB ? selectedB.name : tagFormData.barangay_name || null,
                    category: tagFormData.category,
                    status: tagFormData.status,
                    latitude: tagFormData.latitude,
                    longitude: tagFormData.longitude,
                    color: tagFormData.color,
                    description: tagFormData.description,
                    custom_fields: tagFormData.customFields.filter((f) => f.label.trim() !== ''),
                },
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setIsTagModalOpen(false);
                    },
                }
            );
        } else {
            // Store new Location Tag Pin in database table `gis_location_tags`
            router.post(
                '/gis-location-tags',
                {
                    title: tagFormData.title,
                    barangay_id: tagFormData.barangay_id || null,
                    barangay_name: selectedB ? selectedB.name : tagFormData.barangay_name || null,
                    category: tagFormData.category,
                    status: tagFormData.status,
                    latitude: tagFormData.latitude,
                    longitude: tagFormData.longitude,
                    icon_type: 'pin',
                    color: tagFormData.color,
                    description: tagFormData.description || 'Tagged location point.',
                    custom_fields: tagFormData.customFields.filter((f) => f.label.trim() !== ''),
                },
                {
                    preserveScroll: true,
                    onSuccess: () => {
                        setIsTagModalOpen(false);
                    },
                }
            );
        }
    };

    const handleEditLocationTagModal = (tag: GisLocationTag) => {
        const fields = tag.customFields || tag.custom_fields || [];
        setTagFormData({
            id: tag.id,
            title: tag.title,
            barangay_id: tag.barangay_id || (tag.barangay ? tag.barangay.id : ''),
            barangay_name: tag.barangay_name || (tag.barangay ? tag.barangay.name : ''),
            category: tag.category,
            status: tag.status,
            latitude: tag.latitude,
            longitude: tag.longitude,
            color: tag.color,
            description: tag.description || '',
            customFields: fields.length > 0 ? [...fields] : [{ label: 'Official in Charge', value: '' }],
        });
        setIsTagModalOpen(true);
    };

    const handleDeleteLocationTag = (tagId: string | number) => {
        if (confirm('Delete this location tag pin from the database?')) {
            router.delete(`/gis-location-tags/${tagId}`, {
                preserveScroll: true,
                onSuccess: () => {
                    if (selectedTag?.id === tagId) setSelectedTag(null);
                },
            });
        }
    };

    // Update location tag pin coordinates after drag
    const handleUpdateTagMarkerPosition = (tag: GisLocationTag, newLat: number, newLng: number) => {
        router.put(
            `/gis-location-tags/${tag.id}`,
            {
                latitude: Number(newLat.toFixed(6)),
                longitude: Number(newLng.toFixed(6)),
            },
            {
                preserveScroll: true,
            }
        );
    };

    // Save Polygon Layer Info Form
    const handleOpenAddLayerModal = (layerToEdit?: DynamicGISLayer) => {
        if (layerToEdit) {
            setLayerFormData({
                id: layerToEdit.id,
                name: layerToEdit.name,
                category: layerToEdit.category,
                color: layerToEdit.color,
                borderColor: layerToEdit.borderColor || layerToEdit.color,
                description: layerToEdit.description || '',
                customFields: layerToEdit.customFields && layerToEdit.customFields.length > 0
                    ? [...layerToEdit.customFields]
                    : [{ label: 'Official / Manager', value: '' }],
            });
        } else {
            setLayerFormData({
                name: '',
                category: 'Barangay Boundary',
                color: '#2563eb',
                borderColor: '#1d4ed8',
                description: '',
                customFields: [
                    { label: 'Barangay Captain / Head', value: '' },
                    { label: 'Population / Capacity', value: '' },
                    { label: 'Active Infrastructure Projects', value: '' },
                ],
            });
        }
        setIsAddLayerModalOpen(true);
    };

    const handleSaveLayerForm = (e: React.FormEvent) => {
        e.preventDefault();
        if (!layerFormData.name.trim()) {
            alert('Please enter a layer name.');
            return;
        }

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
            const center = currentMapCenter || talacogonCenter;
            const defaultPolygon = generateBoxShape(center);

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

    const handleAddLayerField = () => {
        setLayerFormData((prev) => ({
            ...prev,
            customFields: [...prev.customFields, { label: '', value: '' }],
        }));
    };

    const handleRemoveLayerField = (index: number) => {
        setLayerFormData((prev) => ({
            ...prev,
            customFields: prev.customFields.filter((_, idx) => idx !== index),
        }));
    };

    const handleAddTagField = () => {
        setTagFormData((prev) => ({
            ...prev,
            customFields: [...prev.customFields, { label: '', value: '' }],
        }));
    };

    const handleRemoveTagField = (index: number) => {
        setTagFormData((prev) => ({
            ...prev,
            customFields: prev.customFields.filter((_, idx) => idx !== index),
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
        <AppShell title="Dashboard" breadcrumbs={['Home', 'Dashboard']}>
            <Head title="Dashboard" />
            <div className="space-y-5">
                {/* Collapsible Executive Summary KPI Metrics Grid (Default Hidden) */}
                <section className="rounded-2xl border border-brand-100 dark:border-slate-800 bg-white dark:bg-slate-900 p-3.5 shadow-2xs transition-all">
                    <button
                        type="button"
                        onClick={() => setIsKpiExpanded(!isKpiExpanded)}
                        className="flex w-full items-center justify-between gap-3 text-left focus:outline-none"
                    >
                        <div className="flex items-center gap-2.5">
                            <div className="rounded-xl bg-brand-50 dark:bg-slate-800 p-2 text-brand-800 dark:text-brand-300">
                                <BarChart3 className="h-4 w-4" />
                            </div>
                            <div>
                                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">Executive Summary Metrics & Project Cost Overview</h4>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {isKpiExpanded
                                        ? 'Click to collapse Executive KPI Cards'
                                        : 'Click to expand 8 Executive KPI metrics & project cost indicators'}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                                {isKpiExpanded ? 'Hide KPIs' : 'Show KPIs'}
                            </span>
                            {isKpiExpanded ? <ChevronUp className="h-4 w-4 text-slate-500" /> : <ChevronDown className="h-4 w-4 text-slate-500" />}
                        </div>
                    </button>

                    {isKpiExpanded && (
                        <div className="mt-3.5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4 border-t border-slate-100 dark:border-slate-800 pt-3.5 transition-all">
                            {kpis.map((item) => {
                                const Icon = item.icon;

                                return (
                                    <div key={item.label} className="rounded-2xl border border-brand-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 p-4 hover:bg-white dark:hover:bg-slate-800 transition-all">
                                        <div className="flex items-start justify-between gap-3">
                                            <div>
                                                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
                                                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-950 dark:text-slate-50">{item.value}</p>
                                            </div>
                                            <div className={`rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-2.5 ${item.tone}`}>
                                                <Icon className="h-4.5 w-4.5" />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* 100% Full Width Dynamic GIS Layer & Location Tag Manager */}
                <section className="space-y-4">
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
                                    <h3 className="text-base font-semibold text-slate-950 dark:text-slate-50">Dynamic GIS Layer & Location Tag System</h3>
                                    <span className="inline-flex items-center gap-1 rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-bold text-brand-900">
                                        <Database className="h-3 w-3 text-brand-700" />
                                        {gisLayers.length} Layers &bull; {locationTags.length} Location Pins
                                    </span>
                                </div>
                                <p className="mt-1 text-xs text-slate-500">
                                    Tag specific map points with dynamic info and barangay assignment, saved in <code>gis_location_tags</code> table.
                                </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {/* Tag New Location Pin Button */}
                                <button
                                    type="button"
                                    onClick={() => {
                                        setClickMode('tag-location');
                                        alert('Click anywhere on the map canvas to drop a new Location Tag Pin!');
                                    }}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-red-700 transition-colors"
                                >
                                    <MapPin className="h-4 w-4" />
                                    📍 Tag Location Pin
                                </button>

                                {/* Dynamic Add Layer Button */}
                                <button
                                    type="button"
                                    onClick={() => handleOpenAddLayerModal()}
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-brand-800 transition-colors"
                                >
                                    <Plus className="h-4 w-4" />
                                    Add Polygon Layer
                                </button>

                                {/* Fullscreen Toggle Button */}
                                <button
                                    type="button"
                                    onClick={() => setIsFullscreenMap(!isFullscreenMap)}
                                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100 transition-colors"
                                    title={isFullscreenMap ? 'Exit Fullscreen (Esc)' : 'Expand Map to Fullscreen'}
                                >
                                    {isFullscreenMap ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                                    {isFullscreenMap ? 'Exit Fullscreen' : 'Fullscreen Map'}
                                </button>
                            </div>
                        </div>

                        {/* Layer Selection & Map Mode Bar */}
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-4 py-3 sm:px-5">
                            <div className="flex flex-wrap items-center gap-3">
                                <div className="flex items-center gap-2">
                                    <span className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                                        <Layers className="h-3.5 w-3.5 text-brand-700" />
                                        Base Map:
                                    </span>
                                    <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-2xs">
                                        <button
                                            type="button"
                                            onClick={() => setSelectedBaseLayer('satellite')}
                                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                                                selectedBaseLayer === 'satellite'
                                                    ? 'bg-brand-700 text-white shadow-xs'
                                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                            }`}
                                        >
                                            <Globe className="h-3.5 w-3.5" />
                                            Satellite
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedBaseLayer('terrain')}
                                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                                                selectedBaseLayer === 'terrain'
                                                    ? 'bg-brand-700 text-white shadow-xs'
                                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                            }`}
                                        >
                                            <Mountain className="h-3.5 w-3.5" />
                                            Terrain
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedBaseLayer('streets')}
                                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-all ${
                                                selectedBaseLayer === 'streets'
                                                    ? 'bg-brand-700 text-white shadow-xs'
                                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                                            }`}
                                        >
                                            <Map className="h-3.5 w-3.5" />
                                            Streets
                                        </button>
                                    </div>
                                </div>

                                {/* Barangay Filter Dropdown Beside Base Map */}
                                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
                                    <span className="flex items-center gap-1 text-xs font-bold text-slate-800">
                                        <Building2 className="h-3.5 w-3.5 text-brand-700" />
                                        Barangay:
                                    </span>
                                    <select
                                        value={barangayFilter}
                                        onChange={(e) => setBarangayFilter(e.target.value)}
                                        className="rounded-xl border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-900 shadow-2xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                                    >
                                        <option value="All">All Barangays (16)</option>
                                        {barangays.map((b) => (
                                            <option key={b.id} value={b.name}>
                                                Brgy. {b.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Active Visual Shape Editor & Mode Toolbar */}
                            {editingLayer ? (
                                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5">
                                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                                        <Move className="h-3.5 w-3.5 text-amber-700" />
                                        Editing: <span className="underline">{editingLayer.name}</span>
                                    </div>

                                    <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-amber-200 shadow-2xs">
                                        <span className="text-[10px] font-bold text-slate-500 px-1">Map Click:</span>
                                        <button
                                            type="button"
                                            onClick={() => setClickMode('relocate-shape')}
                                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition-all ${
                                                clickMode === 'relocate-shape'
                                                    ? 'bg-amber-600 text-white shadow-2xs'
                                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                            }`}
                                        >
                                            <Crosshair className="h-3 w-3" /> Move Shape
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setClickMode('tag-location')}
                                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold transition-all ${
                                                clickMode === 'tag-location'
                                                    ? 'bg-red-600 text-white shadow-2xs'
                                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                            }`}
                                        >
                                            <MapPin className="h-3 w-3" /> Drop Tag Pin
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-amber-200 shadow-2xs">
                                        <span className="text-[10px] font-bold text-slate-500 px-1">Presets:</span>
                                        <button
                                            type="button"
                                            onClick={() => handleApplyShapePreset('box')}
                                            className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-800 hover:bg-slate-200"
                                        >
                                            <Square className="h-3 w-3 text-brand-600" /> Box
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleApplyShapePreset('circle')}
                                            className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-800 hover:bg-slate-200"
                                        >
                                            <Circle className="h-3 w-3 text-emerald-600" /> Circle
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleApplyShapePreset('triangle')}
                                            className="inline-flex items-center gap-1 rounded bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-800 hover:bg-slate-200"
                                        >
                                            <Triangle className="h-3 w-3 text-amber-600" /> Triangle
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleApplyShapePreset('untangle')}
                                            className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-900 border border-indigo-200 hover:bg-indigo-100"
                                        >
                                            <Wand2 className="h-3 w-3 text-indigo-600" /> Fix Lines
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-1.5 ml-2">
                                        <button
                                            type="button"
                                            onClick={() => setEditingLayer(null)}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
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
                            ) : (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setClickMode('tag-location');
                                            alert('Click anywhere on the map to drop a new Location Tag Pin!');
                                        }}
                                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-bold transition-all ${
                                            clickMode === 'tag-location'
                                                ? 'border-red-500 bg-red-50 text-red-700 ring-2 ring-red-500/20'
                                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                        }`}
                                    >
                                        <MapPin className="h-3.5 w-3.5 text-red-600" />
                                        Mode: Drop Location Pin on Click
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* Map Canvas */}
                        <div className={isFullscreenMap ? 'flex-1 pt-3' : 'p-4 sm:p-5'}>
                            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 h-full">
                                <div className={isFullscreenMap ? 'relative h-full w-full' : 'relative h-[680px] w-full'}>
                                    <MapContainer center={talacogonCenter} zoom={13} className="h-full w-full" dragging={false} scrollWheelZoom={false}>
                                        <MapCtrlInteractHandler />
                                        <MapAutoFitter locationTags={locationTags} />
                                        <MapFlyTo targetCenter={flyToCenter} />
                                        <MapResizeHandler isFullscreen={isFullscreenMap} />
                                        <MapClickHandler
                                            isEditing={!!editingLayer}
                                            clickMode={clickMode}
                                            onAddPoint={handleAddPointOnMap}
                                            onMoveShapeToClick={handleRelocateShapeToLocation}
                                            onDropLocationTag={handleDropLocationTagOnMap}
                                            onMapCenterChange={(lat, lng) => setCurrentMapCenter([lat, lng])}
                                        />

                                        <LayersControl position="topright">
                                            <LayersControl.BaseLayer checked={selectedBaseLayer === 'satellite'} name="Satellite">
                                                <TileLayer
                                                    attribution='&copy; <a href="https://www.esri.com/">Esri</a>, Earthstar Geographics'
                                                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                                                />
                                            </LayersControl.BaseLayer>
                                            <LayersControl.BaseLayer checked={selectedBaseLayer === 'terrain'} name="Terrain">
                                                <TileLayer
                                                    attribution='&copy; <a href="https://www.esri.com/">Esri</a>, OpenTopoMap & OpenStreetMap contributors'
                                                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
                                                />
                                            </LayersControl.BaseLayer>
                                            <LayersControl.BaseLayer checked={selectedBaseLayer === 'streets'} name="Streets">
                                                <TileLayer
                                                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                                />
                                            </LayersControl.BaseLayer>
                                        </LayersControl>

                                        {/* Active Base Layer */}
                                        {selectedBaseLayer === 'satellite' && (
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
                                        {selectedBaseLayer === 'terrain' && (
                                            <TileLayer
                                                key="terrain-base"
                                                attribution='&copy; <a href="https://www.esri.com/">Esri</a>'
                                                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}"
                                            />
                                        )}
                                        {selectedBaseLayer === 'streets' && (
                                            <TileLayer
                                                key="streets-base"
                                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                                            />
                                        )}

                                        {/* 1. Render Dynamic GIS Area Polygon Layers */}
                                        {gisLayers
                                            .filter((l) => l.visible)
                                            .map((layer) => {
                                                const isCurrentlyEditing = editingLayer?.id === layer.id;
                                                const isHovered = hoveredLayerId === layer.id;
                                                const isSelected = selectedLayer?.id === layer.id;
                                                const activeCoords = isCurrentlyEditing ? editableCoordinates : layer.coordinates;

                                                return (
                                                    <Polygon
                                                        key={layer.id}
                                                        positions={activeCoords}
                                                        pathOptions={{
                                                            color: isCurrentlyEditing
                                                                ? '#f59e0b'
                                                                : isHovered || isSelected
                                                                ? '#090d16'
                                                                : layer.borderColor || layer.color,
                                                            weight: isCurrentlyEditing ? 4 : isHovered || isSelected ? 3.5 : 2.5,
                                                            fillColor: layer.color,
                                                            fillOpacity: isCurrentlyEditing ? 0.8 : isHovered ? 0.75 : isSelected ? 0.65 : 0.45,
                                                            dashArray: isCurrentlyEditing ? '6, 6' : undefined,
                                                        }}
                                                        eventHandlers={{
                                                            mouseover: () => setHoveredLayerId(layer.id),
                                                            mouseout: () => setHoveredLayerId(null),
                                                            click: () => {
                                                                setSelectedLayer(layer);
                                                                if (layer.center) setFlyToCenter(layer.center);
                                                            },
                                                        }}
                                                    >
                                                        {!editingLayer && (
                                                            <Tooltip sticky direction="top" className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-lg">
                                                                <div className="space-y-1 font-sans text-xs">
                                                                    <div className="flex items-center gap-1.5">
                                                                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: layer.color }} />
                                                                        <p className="font-bold text-slate-900">{layer.name}</p>
                                                                        <span className="rounded-full bg-slate-100 px-2 py-0.2 text-[10px] font-semibold text-slate-700">
                                                                            {layer.category}
                                                                        </span>
                                                                    </div>
                                                                    {layer.description && (
                                                                        <p className="text-slate-600 line-clamp-2">{layer.description}</p>
                                                                    )}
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
                                                                        {layer.description && (
                                                                            <p className="mt-1 text-xs text-slate-600 leading-relaxed">{layer.description}</p>
                                                                        )}
                                                                    </div>

                                                                    {layer.customFields && layer.customFields.length > 0 && (
                                                                        <div className="space-y-1.5">
                                                                            <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1">
                                                                                <Info className="h-3.5 w-3.5 text-brand-600" />
                                                                                Layer Information Details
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
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleOpenAddLayerModal(layer)}
                                                                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-950"
                                                                        >
                                                                            <Edit3 className="h-3.5 w-3.5" /> Edit Info & Fields
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleStartVisualEdit(layer)}
                                                                            className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-white shadow-xs hover:bg-amber-700"
                                                                        >
                                                                            <Move className="h-3.5 w-3.5" /> Reshape Boundary
                                                                        </button>
                                                                    </div>
                                                                </div>
                                                            </Popup>
                                                        )}
                                                    </Polygon>
                                                );
                                            })}

                                        {/* 2. Render Location Tag Pins (Saved in gis_location_tags database table) */}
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
                                                        click: () => {
                                                            handleEditLocationTagModal(tag);
                                                        },
                                                        dragend: (e) => {
                                                            const lat = e.target.getLatLng().lat;
                                                            const lng = e.target.getLatLng().lng;
                                                            handleUpdateTagMarkerPosition(tag, lat, lng);
                                                        },
                                                    }}
                                                >
                                                    {/* Floating Map Popover on Hover displaying ALL Pin Information */}
                                                    <Tooltip sticky direction="top" opacity={1} className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl min-w-[280px] max-w-[360px] whitespace-normal">
                                                        <div className="space-y-2.5 font-sans text-slate-800">
                                                            <div className="border-b border-slate-200 pb-2">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <div className="flex items-center gap-1.5 min-w-0">
                                                                        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: tag.color }} />
                                                                        <h4 className="text-xs font-bold text-slate-950 leading-snug whitespace-normal break-words">{tag.title}</h4>
                                                                    </div>
                                                                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[9px] font-bold ${
                                                                        tag.status === 'Active'
                                                                            ? 'bg-emerald-100 text-emerald-800'
                                                                            : tag.status === 'Under Construction'
                                                                            ? 'bg-amber-100 text-amber-800'
                                                                            : 'bg-slate-100 text-slate-700'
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

                                                            {/* All Custom Dynamic Metadata Information Fields */}
                                                            {fields.length > 0 && (
                                                                <div className="space-y-1">
                                                                    <p className="text-[10px] font-bold text-slate-900 flex items-center gap-1">
                                                                        <Info className="h-3 w-3 text-red-600" />
                                                                        Tag Details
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

                                                            <p className="text-[9px] font-bold text-brand-700 text-center pt-0.5">
                                                                💡 Click pin to edit tag details in modal
                                                            </p>
                                                        </div>
                                                    </Tooltip>
                                                </Marker>
                                            );
                                        })}

                                        {/* Draggable Polygon Handles in Visual Edit Mode */}
                                        {editingLayer && (
                                            <>
                                                <Marker
                                                    position={shapeCentroid}
                                                    draggable={true}
                                                    icon={createCenterMoveIcon(editingLayer.color)}
                                                    eventHandlers={{
                                                        dragstart: (e) => {
                                                            const lat = e.target.getLatLng().lat;
                                                            const lng = e.target.getLatLng().lng;
                                                            setDragBaseCenter([lat, lng]);
                                                            setDragBaseCoordinates([...editableCoordinates]);
                                                        },
                                                        drag: (e) => {
                                                            if (!dragBaseCenter || !dragBaseCoordinates) return;
                                                            const currentLat = e.target.getLatLng().lat;
                                                            const currentLng = e.target.getLatLng().lng;
                                                            const dLat = currentLat - dragBaseCenter[0];
                                                            const dLng = currentLng - dragBaseCenter[1];

                                                            setEditableCoordinates(
                                                                dragBaseCoordinates.map(([lat, lng]) => [lat + dLat, lng + dLng])
                                                            );
                                                        },
                                                        dragend: (e) => {
                                                            if (dragBaseCenter && dragBaseCoordinates) {
                                                                const currentLat = e.target.getLatLng().lat;
                                                                const currentLng = e.target.getLatLng().lng;
                                                                const dLat = currentLat - dragBaseCenter[0];
                                                                const dLng = currentLng - dragBaseCenter[1];

                                                                setEditableCoordinates(
                                                                    dragBaseCoordinates.map(([lat, lng]) => [lat + dLat, lng + dLng])
                                                                );
                                                            }
                                                            setDragBaseCenter(null);
                                                            setDragBaseCoordinates(null);
                                                        },
                                                    }}
                                                >
                                                    <Tooltip permanent direction="top" offset={[0, -16]} className="font-bold text-xs bg-slate-950 text-white border-0 shadow-xl rounded-lg px-2 py-1">
                                                        ✥ Drag Center to Relocate Entire Shape
                                                    </Tooltip>
                                                </Marker>

                                                {editableCoordinates.map((pt, ptIdx) => (
                                                    <Marker
                                                        key={`vertex-${editingLayer.id}-${ptIdx}`}
                                                        position={pt}
                                                        draggable={true}
                                                        icon={createVertexIcon(ptIdx, editingLayer.borderColor || editingLayer.color)}
                                                        eventHandlers={{
                                                            drag: (e) => {
                                                                const lat = e.target.getLatLng().lat;
                                                                const lng = e.target.getLatLng().lng;
                                                                setEditableCoordinates((prev) => {
                                                                    const next = [...prev];
                                                                    next[ptIdx] = [lat, lng];
                                                                    return next;
                                                                });
                                                            },
                                                            dragend: (e) => {
                                                                const lat = e.target.getLatLng().lat;
                                                                const lng = e.target.getLatLng().lng;
                                                                setEditableCoordinates((prev) => {
                                                                    const next = [...prev];
                                                                    next[ptIdx] = [lat, lng];
                                                                    return next;
                                                                });
                                                            },
                                                        }}
                                                    >
                                                        <Tooltip direction="top" offset={[0, -10]}>
                                                            <div className="text-[11px] font-bold text-slate-900 p-0.5">
                                                                Vertex #{ptIdx + 1}
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleRemovePoint(ptIdx);
                                                                    }}
                                                                    className="ml-2 text-red-600 font-bold hover:underline"
                                                                >
                                                                    Delete Point
                                                                </button>
                                                            </div>
                                                        </Tooltip>
                                                    </Marker>
                                                ))}
                                            </>
                                        )}
                                    </MapContainer>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Database GIS Layers & Location Tags Catalog Tabs (100% Width) */}
                    <div className="rounded-2xl border border-brand-100 bg-white p-4 sm:p-5 shadow-xs space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('layers')}
                                    className={`text-sm font-bold pb-1 transition-all border-b-2 ${
                                        activeTab === 'layers'
                                            ? 'border-brand-700 text-brand-900'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    Polygon Layers ({gisLayers.length})
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setActiveTab('tags')}
                                    className={`text-sm font-bold pb-1 transition-all border-b-2 flex items-center gap-1.5 ${
                                        activeTab === 'tags'
                                            ? 'border-red-600 text-red-900'
                                            : 'border-transparent text-slate-500 hover:text-slate-800'
                                    }`}
                                >
                                    📍 Location Tags ({locationTags.length})
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <div className="relative">
                                    <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Search catalog or barangay..."
                                        className="w-48 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-500"
                                    />
                                </div>

                                {/* Filter by Barangay Dropdown */}
                                <select
                                    value={barangayFilter}
                                    onChange={(e) => setBarangayFilter(e.target.value)}
                                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500 font-semibold"
                                >
                                    <option value="All">All Barangays (16)</option>
                                    {barangays.map((b) => (
                                        <option key={b.id} value={b.name}>
                                            Brgy. {b.name}
                                        </option>
                                    ))}
                                </select>

                                {/* Filter by Category Dropdown */}
                                <select
                                    value={categoryFilter}
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                >
                                    <option value="All">All Categories</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.name}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        {/* TAB 1: Polygon Layers Cards Grid */}
                        {activeTab === 'layers' && (
                            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 max-h-[440px] overflow-y-auto pr-1">
                                {filteredLayers.map((layer) => {
                                    const isSelected = selectedLayer?.id === layer.id;
                                    const isEditingThis = editingLayer?.id === layer.id;

                                    return (
                                        <div
                                            key={layer.id}
                                            className={`group relative flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all ${
                                                isEditingThis
                                                    ? 'border-amber-500 bg-amber-50/60 ring-2 ring-amber-500/30'
                                                    : isSelected
                                                    ? 'border-brand-500 bg-brand-50/50 ring-2 ring-brand-500/20'
                                                    : layer.visible
                                                    ? 'border-slate-200 bg-slate-50/50 hover:bg-white'
                                                    : 'border-slate-200 bg-slate-100/60 opacity-60'
                                            }`}
                                        >
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span
                                                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10 shadow-2xs"
                                                            style={{ backgroundColor: layer.color }}
                                                        />
                                                        <p className="truncate text-xs font-bold text-slate-950">{layer.name}</p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleToggleVisibility(layer)}
                                                        className={`shrink-0 rounded-lg p-1 transition-colors ${
                                                            layer.visible
                                                                ? 'text-brand-700 bg-brand-50 hover:bg-brand-100'
                                                                : 'text-slate-400 bg-slate-200/60 hover:text-slate-700'
                                                        }`}
                                                        title={layer.visible ? 'Hide Layer on Map' : 'Show Layer on Map'}
                                                    >
                                                        {layer.visible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                                    </button>
                                                </div>

                                                <div className="mt-2 flex items-center gap-1.5">
                                                    <span className="rounded-md bg-slate-200/60 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                                                        {layer.category}
                                                    </span>
                                                    <span className="text-[10px] text-slate-500">
                                                        {layer.coordinates.length} Vertices
                                                    </span>
                                                </div>

                                                {layer.description && (
                                                    <p className="mt-2 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                                                        {layer.description}
                                                    </p>
                                                )}
                                            </div>

                                            {layer.customFields && layer.customFields.length > 0 && (
                                                <div className="mt-2.5 pt-2 border-t border-slate-200/60 space-y-1">
                                                    {layer.customFields.slice(0, 2).map((f, fIdx) => (
                                                        <div key={fIdx} className="flex justify-between text-[10px]">
                                                            <span className="text-slate-500 font-medium truncate">{f.label}:</span>
                                                            <span className="text-slate-900 font-bold truncate max-w-[120px]">{f.value}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2 text-[10px]">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedLayer(layer);
                                                        if (layer.center) setFlyToCenter(layer.center);
                                                    }}
                                                    className="font-medium text-slate-600 hover:text-slate-950 flex items-center gap-1"
                                                >
                                                    <MapPin className="h-3 w-3 text-brand-600" /> Focus Map
                                                </button>

                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenAddLayerModal(layer)}
                                                        className="font-semibold text-slate-700 hover:text-slate-950 px-1.5 py-0.5 rounded hover:bg-slate-200/60"
                                                    >
                                                        <Edit3 className="h-3 w-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleStartVisualEdit(layer)}
                                                        className="font-bold text-amber-900 hover:text-amber-950 flex items-center gap-1 rounded bg-amber-100/80 px-2 py-0.5 border border-amber-300"
                                                    >
                                                        <Move className="h-3 w-3 text-amber-700" /> Edit Boundary
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteLayer(layer.id)}
                                                        className="text-red-500 hover:text-red-700 p-0.5 rounded hover:bg-red-50"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                        {/* TAB 2: Location Tags Cards Grid (Stored in gis_location_tags table with Barangay assignment) */}
                        {activeTab === 'tags' && (
                            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 max-h-[440px] overflow-y-auto pr-1">
                                {filteredTags.map((tag) => {
                                    const fields = tag.customFields || tag.custom_fields || [];
                                    const bName = tag.barangay_name || (tag.barangay ? tag.barangay.name : null);

                                    return (
                                        <div
                                            key={tag.id}
                                            className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-left transition-all hover:bg-white"
                                        >
                                            <div>
                                                <div className="flex items-start justify-between gap-2">
                                                    <div className="flex items-center gap-2 min-w-0">
                                                        <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: tag.color }} />
                                                        <p className="truncate text-xs font-bold text-slate-950">{tag.title}</p>
                                                    </div>
                                                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.2 text-[9px] font-bold text-emerald-800">
                                                        {tag.status}
                                                    </span>
                                                </div>

                                                <div className="mt-1 flex items-center justify-between gap-1">
                                                    <span className="text-[10px] font-semibold text-slate-500">{tag.category}</span>
                                                    {bName && (
                                                        <span className="rounded bg-brand-50 border border-brand-200 px-1.5 py-0.2 text-[9px] font-bold text-brand-800">
                                                            Brgy. {bName}
                                                        </span>
                                                    )}
                                                </div>

                                                {tag.description && (
                                                    <p className="mt-1.5 text-[11px] text-slate-600 line-clamp-2 leading-relaxed">{tag.description}</p>
                                                )}
                                            </div>

                                            {fields.length > 0 && (
                                                <div className="mt-2.5 pt-2 border-t border-slate-200/60 space-y-1">
                                                    {fields.slice(0, 2).map((f, fIdx) => (
                                                        <div key={fIdx} className="flex justify-between text-[10px]">
                                                            <span className="text-slate-500 font-medium truncate">{f.label}:</span>
                                                            <span className="text-slate-900 font-bold truncate max-w-[120px]">{f.value}</span>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="mt-3 flex items-center justify-between border-t border-slate-200/60 pt-2 text-[10px]">
                                                <button
                                                    type="button"
                                                    onClick={() => setFlyToCenter([tag.latitude, tag.longitude])}
                                                    className="font-medium text-slate-600 hover:text-slate-950 flex items-center gap-1"
                                                >
                                                    <MapPin className="h-3 w-3 text-red-600" /> Focus Pin
                                                </button>

                                                <div className="flex items-center gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleEditLocationTagModal(tag)}
                                                        className="font-semibold text-slate-700 hover:text-slate-950 px-1.5 py-0.5 rounded hover:bg-slate-200/60"
                                                    >
                                                        <Edit3 className="h-3 w-3" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeleteLocationTag(tag.id)}
                                                        className="text-red-500 hover:text-red-700 p-0.5 rounded hover:bg-red-50"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </section>

                {/* 2. Engineering Dashboard Analytics Section */}
                <section className="space-y-4 pt-2">
                    <div className="rounded-2xl border border-brand-100 bg-white p-5 shadow-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                            <div>
                                <h3 className="text-base font-semibold text-slate-950">Engineering Analytics & Operational Signals</h3>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    Real-time graphs, performance trends, and resource distribution metrics for the district engineering office.
                                </p>
                            </div>
                            <span className="rounded-full bg-forest-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-forest-800">
                                Analytics Center
                            </span>
                        </div>

                        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {chartCards.map((card, index) => (
                                <div key={card} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 hover:bg-white transition-all">
                                    <div className="flex items-center justify-between">
                                        <p className="text-xs font-semibold text-slate-800">{card}</p>
                                        <BarChart3 className="h-3.5 w-3.5 text-brand-600" />
                                    </div>
                                    <div className="mt-3 h-28 rounded-xl bg-white p-3 shadow-inner border border-slate-100">
                                        <div className="flex h-full items-end gap-2">
                                            {[38, 56, 44, 72, 66, 84, 58].map((height, barIndex) => {
                                                const barTones = ['bg-forest-600', 'bg-brand-500', 'bg-sky-500', 'bg-amber-500'];
                                                const barTone = barTones[(index + barIndex) % barTones.length];

                                                return (
                                                    <div
                                                        key={`${card}-${barIndex}`}
                                                        className={`flex-1 rounded-t-lg ${barTone}`}
                                                        style={{ height: `${height}%` }}
                                                    />
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Field Operations Banner Card */}
                    <div className="rounded-2xl border border-brand-100 bg-slate-950 p-5 text-white shadow-xs flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3.5 max-w-2xl">
                            <div className="rounded-2xl bg-brand-300/20 p-3 shrink-0">
                                <HardHat className="h-6 w-6 text-brand-200" />
                            </div>
                            <div>
                                <p className="text-xs text-slate-300 font-medium">Field Operations & Management</p>
                                <h3 className="text-lg font-bold text-white">Project Management Center</h3>
                                <p className="mt-1 text-xs leading-5 text-slate-300">
                                    Track inspections, work orders, materials, and construction progress with a single, professional engineering workspace built for municipal teams.
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <Link href="/projects" className="rounded-xl bg-brand-300 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-brand-200 transition-colors">
                                Open Projects
                            </Link>
                            <Link href="/documents" className="rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white hover:bg-white/10 transition-colors">
                                Open Documents
                            </Link>
                        </div>
                    </div>
                </section>
            </div>

            {/* Modal 1: Tag New Location Pin (Saves in `gis_location_tags` database table) */}
            {isTagModalOpen && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 my-auto max-h-[90vh]">
                        <form onSubmit={handleSaveTagForm}>
                            <div className="flex items-center justify-between border-b border-slate-100 bg-red-50 px-5 py-3.5">
                                <div className="flex items-center gap-2">
                                    <MapPin className="h-4 w-4 text-red-600" />
                                    <h3 className="font-bold text-slate-900 text-sm">
                                        {tagFormData.id ? 'Edit Location Tag Details' : '📍 Tag Location Pin in Database'}
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsTagModalOpen(false)}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Location Tag Title / Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={tagFormData.title}
                                        onChange={(e) => setTagFormData({ ...tagFormData, title: e.target.value })}
                                        placeholder="e.g. Sabang Gibong Flood Evacuation Center"
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                                    />
                                </div>

                                {/* Barangay Selection Field */}
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Barangay Location <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={tagFormData.barangay_id}
                                        onChange={(e) => {
                                            const selectedB = barangays.find((b) => String(b.id) === e.target.value);
                                            setTagFormData({
                                                ...tagFormData,
                                                barangay_id: e.target.value,
                                                barangay_name: selectedB ? selectedB.name : '',
                                            });
                                        }}
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500 font-semibold"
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
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Category (Dynamic Library)</label>
                                        <select
                                            value={tagFormData.category}
                                            onChange={(e) => setTagFormData({ ...tagFormData, category: e.target.value })}
                                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        >
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.name}>
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Status (Dynamic Library)</label>
                                        <select
                                            value={tagFormData.status}
                                            onChange={(e) => setTagFormData({ ...tagFormData, status: e.target.value })}
                                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                                        >
                                            {statuses.map((st) => (
                                                <option key={st.id} value={st.name}>
                                                    {st.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div className="grid grid-cols-3 gap-2">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
                                        <input
                                            type="number"
                                            step="any"
                                            required
                                            value={tagFormData.latitude}
                                            onChange={(e) => setTagFormData({ ...tagFormData, latitude: parseFloat(e.target.value) })}
                                            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
                                        <input
                                            type="number"
                                            step="any"
                                            required
                                            value={tagFormData.longitude}
                                            onChange={(e) => setTagFormData({ ...tagFormData, longitude: parseFloat(e.target.value) })}
                                            className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs text-slate-900"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Pin Color</label>
                                        <input
                                            type="color"
                                            value={tagFormData.color}
                                            onChange={(e) => setTagFormData({ ...tagFormData, color: e.target.value })}
                                            className="h-8 w-full cursor-pointer rounded-lg border border-slate-300 p-0.5 bg-white"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tag Description</label>
                                    <textarea
                                        rows={3}
                                        value={tagFormData.description}
                                        onChange={(e) => setTagFormData({ ...tagFormData, description: e.target.value })}
                                        placeholder="Enter details about this tagged location..."
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
                                    />
                                </div>

                                {/* Custom Key-Value Fields */}
                                <div className="space-y-2 pt-2 border-t border-slate-100">
                                    <div className="flex items-center justify-between">
                                        <label className="block text-xs font-bold text-slate-900">
                                            Custom Tag Information Fields
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleAddTagField}
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600 hover:text-red-800"
                                        >
                                            <Plus className="h-3 w-3" /> Add Field
                                        </button>
                                    </div>

                                    <div className="space-y-2">
                                        {tagFormData.customFields.map((field, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={field.label}
                                                    onChange={(e) => {
                                                        const next = [...tagFormData.customFields];
                                                        next[idx].label = e.target.value;
                                                        setTagFormData({ ...tagFormData, customFields: next });
                                                    }}
                                                    placeholder="Label (e.g. Inspector)"
                                                    className="w-1/2 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                                                />
                                                <input
                                                    type="text"
                                                    value={field.value}
                                                    onChange={(e) => {
                                                        const next = [...tagFormData.customFields];
                                                        next[idx].value = e.target.value;
                                                        setTagFormData({ ...tagFormData, customFields: next });
                                                    }}
                                                    placeholder="Value (e.g. Engr. Santos)"
                                                    className="w-1/2 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveTagField(idx)}
                                                    className="text-red-500 hover:text-red-700 p-1"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
                                <button
                                    type="button"
                                    onClick={() => setIsTagModalOpen(false)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-red-700"
                                >
                                    <Save className="h-3.5 w-3.5" />
                                    Save Tag Pin to Database
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal 2: Add/Edit Dynamic Polygon Layer */}
            {isAddLayerModalOpen && (
                <div className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
                    <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200 my-auto max-h-[90vh]">
                        <form onSubmit={handleSaveLayerForm}>
                            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-5 py-3.5">
                                <div className="flex items-center gap-2">
                                    <Tag className="h-4 w-4 text-brand-700" />
                                    <h3 className="font-bold text-slate-900 text-sm">
                                        {layerFormData.id ? 'Edit Database GIS Layer' : 'Add New Polygon Layer'}
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsAddLayerModalOpen(false)}
                                    className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            </div>

                            <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Layer Title / Name <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={layerFormData.name}
                                        onChange={(e) => setLayerFormData({ ...layerFormData, name: e.target.value })}
                                        placeholder="e.g. San Martin Drainage Channel Zone"
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                                        <select
                                            value={layerFormData.category}
                                            onChange={(e) => setLayerFormData({ ...layerFormData, category: e.target.value as LayerCategory })}
                                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                        >
                                            {categories.map((cat) => (
                                                <option key={cat.id} value={cat.name}>
                                                    {cat.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Theme Color</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="color"
                                                value={layerFormData.color}
                                                onChange={(e) =>
                                                    setLayerFormData({
                                                        ...layerFormData,
                                                        color: e.target.value,
                                                        borderColor: e.target.value,
                                                    })
                                                }
                                                className="h-8 w-12 cursor-pointer rounded-lg border border-slate-300 p-0.5 bg-white"
                                            />
                                            <span className="text-xs font-mono text-slate-600">{layerFormData.color}</span>
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Layer Overview & Description</label>
                                    <textarea
                                        rows={3}
                                        value={layerFormData.description}
                                        onChange={(e) => setLayerFormData({ ...layerFormData, description: e.target.value })}
                                        placeholder="Provide detailed description of this GIS layer..."
                                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                                    />
                                </div>

                                {/* Dynamic Key-Value Information Fields */}
                                <div className="space-y-2 pt-2 border-t border-slate-100">
                                    <div className="flex items-center justify-between">
                                        <label className="block text-xs font-bold text-slate-900">
                                            Custom Layer Information Fields
                                        </label>
                                        <button
                                            type="button"
                                            onClick={handleAddLayerField}
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-700 hover:text-brand-900"
                                        >
                                            <Plus className="h-3 w-3" /> Add Field
                                        </button>
                                    </div>

                                    <div className="space-y-2">
                                        {layerFormData.customFields.map((field, idx) => (
                                            <div key={idx} className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    value={field.label}
                                                    onChange={(e) => {
                                                        const next = [...layerFormData.customFields];
                                                        next[idx].label = e.target.value;
                                                        setLayerFormData({ ...layerFormData, customFields: next });
                                                    }}
                                                    placeholder="Label (e.g. Captain / Status)"
                                                    className="w-1/2 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                                                />
                                                <input
                                                    type="text"
                                                    value={field.value}
                                                    onChange={(e) => {
                                                        const next = [...layerFormData.customFields];
                                                        next[idx].value = e.target.value;
                                                        setLayerFormData({ ...layerFormData, customFields: next });
                                                    }}
                                                    placeholder="Value (e.g. Hon. Juan / Active)"
                                                    className="w-1/2 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemoveLayerField(idx)}
                                                    className="text-red-500 hover:text-red-700 p-1"
                                                >
                                                    <X className="h-3.5 w-3.5" />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50 px-5 py-3">
                                <button
                                    type="button"
                                    onClick={() => setIsAddLayerModalOpen(false)}
                                    className="rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-brand-800"
                                >
                                    <Save className="h-3.5 w-3.5" />
                                    {layerFormData.id ? 'Save to Database' : 'Save & Draw Layer'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppShell>
    );
}
