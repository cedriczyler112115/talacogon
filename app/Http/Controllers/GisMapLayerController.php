<?php

namespace App\Http\Controllers;

use App\Models\GisMapLayer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class GisMapLayerController extends Controller
{
    public function index(): JsonResponse
    {
        $layers = GisMapLayer::orderBy('id', 'asc')->get();

        return response()->json($layers);
    }

    public function store(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:255'],
            'shape_type' => ['nullable', 'string', 'max:50'],
            'color' => ['required', 'string', 'max:50'],
            'border_color' => ['nullable', 'string', 'max:50'],
            'visible' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string'],
            'custom_fields' => ['nullable', 'array'],
            'center' => ['nullable', 'array'],
            'coordinates' => ['required', 'array', 'min:3'],
        ]);

        $layer = GisMapLayer::create([
            'name' => $validated['name'],
            'category' => $validated['category'],
            'shape_type' => $validated['shape_type'] ?? 'polygon',
            'color' => $validated['color'],
            'border_color' => $validated['border_color'] ?? $validated['color'],
            'visible' => $validated['visible'] ?? true,
            'description' => $validated['description'] ?? null,
            'custom_fields' => $validated['custom_fields'] ?? [],
            'center' => $validated['center'] ?? null,
            'coordinates' => $validated['coordinates'],
        ]);

        if ($request->wantsJson()) {
            return response()->json($layer, 201);
        }

        return back()->with('success', 'GIS Layer created successfully.');
    }

    public function update(Request $request, GisMapLayer $gisMapLayer): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'category' => ['sometimes', 'required', 'string', 'max:255'],
            'shape_type' => ['nullable', 'string', 'max:50'],
            'color' => ['sometimes', 'required', 'string', 'max:50'],
            'border_color' => ['nullable', 'string', 'max:50'],
            'visible' => ['nullable', 'boolean'],
            'description' => ['nullable', 'string'],
            'custom_fields' => ['nullable', 'array'],
            'center' => ['nullable', 'array'],
            'coordinates' => ['sometimes', 'required', 'array', 'min:3'],
        ]);

        $gisMapLayer->update($validated);

        if ($request->wantsJson()) {
            return response()->json($gisMapLayer);
        }

        return back()->with('success', 'GIS Layer updated successfully.');
    }

    public function toggle(GisMapLayer $gisMapLayer, Request $request): RedirectResponse|JsonResponse
    {
        $gisMapLayer->update([
            'visible' => ! $gisMapLayer->visible,
        ]);

        if ($request->wantsJson()) {
            return response()->json($gisMapLayer);
        }

        return back()->with('success', 'Layer visibility updated.');
    }

    public function destroy(GisMapLayer $gisMapLayer, Request $request): RedirectResponse|JsonResponse
    {
        $gisMapLayer->delete();

        if ($request->wantsJson()) {
            return response()->json(['message' => 'Layer deleted successfully.']);
        }

        return back()->with('success', 'GIS Layer deleted successfully.');
    }
}
