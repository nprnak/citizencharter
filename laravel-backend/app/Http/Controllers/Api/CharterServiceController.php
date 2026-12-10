<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\CharterService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CharterServiceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $query = CharterService::with(['documents', 'feeOptions'])
            ->where('is_published', true)
            ->orderBy('sn');

        if ($category = $request->query('category')) {
            if ($category !== 'all') {
                $query->where('category_id', $category);
            }
        }

        if ($request->boolean('freeOnly')) {
            $query->where('is_free', true);
        }

        if ($search = trim((string) $request->query('q', ''))) {
            $query->where(function ($q) use ($search) {
                $q->where('title_ne', 'like', "%{$search}%")
                  ->orWhere('title_en', 'like', "%{$search}%")
                  ->orWhere('summary_ne', 'like', "%{$search}%")
                  ->orWhere('summary_en', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'categories' => Category::orderBy('sort_order')->get(),
            'services' => $query->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'sn' => 'required|integer|min:1|unique:charter_services,sn',
            'slug' => 'required|string|max:120|unique:charter_services,slug',
            'category_id' => 'required|exists:categories,id',
            'title_ne' => 'required|string|max:255',
            'title_en' => 'required|string|max:255',
            'summary_ne' => 'required|string',
            'summary_en' => 'required|string',
            'fee_ne' => 'required|string|max:255',
            'fee_en' => 'required|string|max:255',
            'is_free' => 'boolean',
            'time_ne' => 'required|string|max:255',
            'time_en' => 'required|string|max:255',
            'officer_ne' => 'required|string|max:255',
            'officer_en' => 'required|string|max:255',
            'online_portal_url' => 'nullable|url',
            'documents' => 'required|array|min:1',
            'documents.*.title_ne' => 'required|string',
            'documents.*.title_en' => 'required|string',
        ]);

        $service = DB::transaction(function () use ($validated, $request) {
            $svc = CharterService::create($validated);
            foreach ($validated['documents'] as $i => $doc) {
                $svc->documents()->create([
                    'sort_order' => $i + 1,
                    'title_ne' => $doc['title_ne'],
                    'title_en' => $doc['title_en'],
                ]);
            }
            if ($request->has('fee_options')) {
                foreach ($request->input('fee_options', []) as $i => $opt) {
                    $svc->feeOptions()->create([
                        'sort_order' => $i + 1,
                        'label_ne' => $opt['label_ne'],
                        'label_en' => $opt['label_en'],
                        'amount_ne' => $opt['amount_ne'],
                        'amount_en' => $opt['amount_en'],
                    ]);
                }
            }
            return $svc->load(['documents', 'feeOptions']);
        });

        return response()->json($service, 201);
    }

    public function update(Request $request, int $sn): JsonResponse
    {
        $service = CharterService::where('sn', $sn)->firstOrFail();
        $validated = $request->validate([
            'category_id' => 'required|exists:categories,id',
            'title_ne' => 'required|string|max:255',
            'title_en' => 'required|string|max:255',
            'summary_ne' => 'required|string',
            'summary_en' => 'required|string',
            'fee_ne' => 'required|string|max:255',
            'fee_en' => 'required|string|max:255',
            'is_free' => 'boolean',
            'time_ne' => 'required|string|max:255',
            'time_en' => 'required|string|max:255',
            'officer_ne' => 'required|string|max:255',
            'officer_en' => 'required|string|max:255',
            'online_portal_url' => 'nullable|url',
            'documents' => 'required|array|min:1',
        ]);

        DB::transaction(function () use ($service, $validated, $request) {
            $service->update($validated);
            $service->documents()->delete();
            foreach ($validated['documents'] as $i => $doc) {
                $service->documents()->create([
                    'sort_order' => $i + 1,
                    'title_ne' => $doc['title_ne'],
                    'title_en' => $doc['title_en'],
                ]);
            }
            if ($request->has('fee_options')) {
                $service->feeOptions()->delete();
                foreach ($request->input('fee_options', []) as $i => $opt) {
                    $service->feeOptions()->create([
                        'sort_order' => $i + 1,
                        'label_ne' => $opt['label_ne'],
                        'label_en' => $opt['label_en'],
                        'amount_ne' => $opt['amount_ne'],
                        'amount_en' => $opt['amount_en'],
                    ]);
                }
            }
        });

        return response()->json($service->fresh(['documents', 'feeOptions']));
    }

    public function destroy(int $sn): JsonResponse
    {
        $service = CharterService::where('sn', $sn)->firstOrFail();
        $service->delete();
        return response()->json(['deleted' => true, 'sn' => $sn]);
    }
}
