<?php

namespace App\Http\Controllers;

use App\Models\GisLocationTag;
use App\Models\LibBarangay;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class GisLocationTagController extends Controller
{
    public function index(): JsonResponse
    {
        $tags = GisLocationTag::with('barangay')->orderBy('id', 'asc')->get();

        return response()->json($tags);
    }

    public function store(Request $request): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'barangay_id' => ['nullable'],
            'barangay_name' => ['nullable', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'max:100'],
            'latitude' => ['required', 'numeric'],
            'longitude' => ['required', 'numeric'],
            'icon_type' => ['nullable', 'string', 'max:50'],
            'color' => ['required', 'string', 'max:50'],
            'description' => ['nullable', 'string'],
            'custom_fields' => ['nullable', 'array'],
        ]);

        if (! empty($validated['barangay_id']) && empty($validated['barangay_name'])) {
            $b = LibBarangay::find($validated['barangay_id']);
            $validated['barangay_name'] = $b?->name;
        }

        $tag = GisLocationTag::create([
            'title' => $validated['title'],
            'barangay_id' => $validated['barangay_id'] ?? null,
            'barangay_name' => $validated['barangay_name'] ?? null,
            'category' => $validated['category'],
            'status' => $validated['status'] ?? 'Active',
            'latitude' => $validated['latitude'],
            'longitude' => $validated['longitude'],
            'icon_type' => $validated['icon_type'] ?? 'pin',
            'color' => $validated['color'],
            'description' => $validated['description'] ?? null,
            'custom_fields' => $validated['custom_fields'] ?? [],
        ]);

        if ($request->wantsJson()) {
            return response()->json($tag->load('barangay'), 201);
        }

        return back()->with('success', 'Location Tag created successfully.');
    }

    public function update(Request $request, GisLocationTag $gisLocationTag): RedirectResponse|JsonResponse
    {
        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'barangay_id' => ['nullable'],
            'barangay_name' => ['nullable', 'string', 'max:255'],
            'category' => ['sometimes', 'required', 'string', 'max:255'],
            'status' => ['nullable', 'string', 'max:100'],
            'latitude' => ['sometimes', 'required', 'numeric'],
            'longitude' => ['sometimes', 'required', 'numeric'],
            'icon_type' => ['nullable', 'string', 'max:50'],
            'color' => ['sometimes', 'required', 'string', 'max:50'],
            'description' => ['nullable', 'string'],
            'custom_fields' => ['nullable', 'array'],
        ]);

        if (! empty($validated['barangay_id'])) {
            $b = LibBarangay::find($validated['barangay_id']);
            $validated['barangay_name'] = $b?->name;
        }

        $gisLocationTag->update($validated);

        if ($request->wantsJson()) {
            return response()->json($gisLocationTag->load('barangay'));
        }

        return back()->with('success', 'Location Tag updated successfully.');
    }

    public function destroy(GisLocationTag $gisLocationTag, Request $request): RedirectResponse|JsonResponse
    {
        $gisLocationTag->delete();

        if ($request->wantsJson()) {
            return response()->json(['message' => 'Location Tag deleted successfully.']);
        }

        return back()->with('success', 'Location Tag deleted successfully.');
    }
}
