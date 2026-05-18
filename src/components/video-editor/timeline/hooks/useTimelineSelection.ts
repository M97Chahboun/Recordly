import { useCallback, useMemo, useState } from "react";
import { v4 as uuidv4 } from "uuid";
import type { TimelineRegion } from "../core/timelineTypes";
import type { ZoomRegion, ClipRegion, AnnotationRegion, AudioRegion } from "../../types";

interface UseTimelineSelectionParams {
	totalMs: number;
	currentTimeMs: number;
	zoomRegions: TimelineRegion[];
	clipRegions: TimelineRegion[];
	annotationRegions: (TimelineRegion & { zIndex: number })[];
	audioRegions: TimelineRegion[];
	selectedZoomId: string | null;
	selectedClipId?: string | null;
	selectedAnnotationId?: string | null;
	selectedAudioId?: string | null;
	onZoomDelete: (id: string) => void;
	onClipDelete?: (id: string) => void;
	onAnnotationDelete?: (id: string) => void;
	onAudioDelete?: (id: string) => void;
	onSelectZoom: (id: string | null) => void;
	onSelectClip?: (id: string | null) => void;
	onSelectAnnotation?: (id: string | null) => void;
	onSelectAudio?: (id: string | null) => void;
	onZoomAdded?: (span: { start: number; end: number }) => void;
	onClipSplit?: (splitMs: number) => void;
	onAnnotationAdded?: (span: { start: number; end: number }, trackIndex?: number) => void;
	onAudioAdded?: (span: { start: number; end: number }, audioPath: string, trackIndex?: number) => void;
	allZoomRegions?: ZoomRegion[];
	allClipRegions?: ClipRegion[];
	allAnnotationRegions?: AnnotationRegion[];
	allAudioRegions?: AudioRegion[];
	onZoomAddedWithAttributes?: (region: ZoomRegion) => void;
	onClipAdded?: (region: ClipRegion) => void;
	onAnnotationAddedWithAttributes?: (region: AnnotationRegion) => void;
	onAudioAddedWithAttributes?: (region: AudioRegion) => void;
}

export function useTimelineSelection({
	totalMs,
	currentTimeMs,
	zoomRegions,
	clipRegions,
	annotationRegions,
	audioRegions,
	selectedZoomId,
	selectedClipId,
	selectedAnnotationId,
	selectedAudioId,
	onZoomDelete,
	onClipDelete,
	onAnnotationDelete,
	onAudioDelete,
	onSelectZoom,
	onSelectClip,
	onSelectAnnotation,
	onSelectAudio,
	onZoomAdded,
	onClipSplit,
	onAnnotationAdded,
	onAudioAdded,
	allZoomRegions,
	allClipRegions,
	allAnnotationRegions,
	allAudioRegions,
	onZoomAddedWithAttributes,
	onClipAdded,
	onAnnotationAddedWithAttributes,
	onAudioAddedWithAttributes,
}: UseTimelineSelectionParams) {
	const [keyframes, setKeyframes] = useState<{ id: string; time: number }[]>([]);
	const [selectedKeyframeId, setSelectedKeyframeId] = useState<string | null>(null);
	const [selectAllBlocksActive, setSelectAllBlocksActive] = useState(false);

	const addKeyframe = useCallback(() => {
		if (totalMs === 0) return;
		const time = Math.max(0, Math.min(currentTimeMs, totalMs));
		if (keyframes.some((kf) => Math.abs(kf.time - time) < 1)) return;
		setKeyframes((prev) => [...prev, { id: uuidv4(), time }]);
	}, [currentTimeMs, totalMs, keyframes]);

	const deleteSelectedKeyframe = useCallback(() => {
		if (!selectedKeyframeId) return;
		setKeyframes((prev) => prev.filter((kf) => kf.id !== selectedKeyframeId));
		setSelectedKeyframeId(null);
	}, [selectedKeyframeId]);

	const duplicateSelected = useCallback(() => {
		const duration = 2000; // Default duration for duplicated items in ms
		
		if (selectedZoomId && allZoomRegions) {
			const source = allZoomRegions.find((z) => z.id === selectedZoomId);
			if (!source) return;
			
			const newStart = Math.min(source.endMs, Math.max(0, totalMs - duration));
			const newEnd = Math.min(newStart + duration, totalMs);
			
			const newRegion: ZoomRegion = {
				...source,
				id: `zoom-${uuidv4()}`,
				startMs: newStart,
				endMs: newEnd,
			};
			
			if (onZoomAddedWithAttributes) {
				onZoomAddedWithAttributes(newRegion);
			} else if (onZoomAdded) {
				onZoomAdded({ start: newStart, end: newEnd });
			}
			return;
		}
		
		if (selectedClipId && allClipRegions) {
			const source = allClipRegions.find((c) => c.id === selectedClipId);
			if (!source) return;
			
			// For clips, duplicate by creating a new clip with the same attributes
			const newStart = Math.min(source.endMs, Math.max(0, totalMs - (source.endMs - source.startMs)));
			const newEnd = Math.min(newStart + (source.endMs - source.startMs), totalMs);
			
			const newRegion: ClipRegion = {
				...source,
				id: `clip-${uuidv4()}`,
				startMs: newStart,
				endMs: newEnd,
			};
			
			if (onClipAdded) {
				onClipAdded(newRegion);
			}
			return;
		}
		
		if (selectedAnnotationId && allAnnotationRegions) {
			const source = allAnnotationRegions.find((a) => a.id === selectedAnnotationId);
			if (!source) return;
			
			const newStart = Math.min(source.endMs, Math.max(0, totalMs - duration));
			const newEnd = Math.min(newStart + duration, totalMs);
			
			const newRegion: AnnotationRegion = {
				...source,
				id: `annotation-${uuidv4()}`,
				startMs: newStart,
				endMs: newEnd,
			};
			
			if (onAnnotationAddedWithAttributes) {
				onAnnotationAddedWithAttributes(newRegion);
			} else if (onAnnotationAdded) {
				onAnnotationAdded({ start: newStart, end: newEnd }, source.trackIndex ?? 0);
			}
			return;
		}
		
		if (selectedAudioId && allAudioRegions) {
			const source = allAudioRegions.find((a) => a.id === selectedAudioId);
			if (!source) return;
			
			const newStart = Math.min(source.endMs, Math.max(0, totalMs - duration));
			const newEnd = Math.min(newStart + duration, totalMs);
			
			const newRegion: AudioRegion = {
				...source,
				id: `audio-${uuidv4()}`,
				startMs: newStart,
				endMs: newEnd,
			};
			
			if (onAudioAddedWithAttributes) {
				onAudioAddedWithAttributes(newRegion);
			} else if (onAudioAdded) {
				onAudioAdded({ start: newStart, end: newEnd }, source.audioPath, source.trackIndex);
			}
			return;
		}
	}, [
		selectedZoomId,
		selectedClipId,
		selectedAnnotationId,
		selectedAudioId,
		allZoomRegions,
		allClipRegions,
		allAnnotationRegions,
		allAudioRegions,
		totalMs,
		onZoomAdded,
		onClipSplit,
		onAnnotationAdded,
		onAudioAdded,
		onZoomAddedWithAttributes,
		onClipAdded,
		onAnnotationAddedWithAttributes,
		onAudioAddedWithAttributes,
	]);

	const handleKeyframeMove = useCallback(
		(id: string, newTime: number) => {
			setKeyframes((prev) =>
				prev.map((kf) =>
					kf.id === id ? { ...kf, time: Math.max(0, Math.min(newTime, totalMs)) } : kf,
				),
			);
		},
		[totalMs],
	);

	const deleteSelectedZoom = useCallback(() => {
		if (!selectedZoomId) return;
		onZoomDelete(selectedZoomId);
		onSelectZoom(null);
	}, [selectedZoomId, onZoomDelete, onSelectZoom]);

	const deleteSelectedClip = useCallback(() => {
		if (!selectedClipId || !onClipDelete || !onSelectClip) return;
		onClipDelete(selectedClipId);
		onSelectClip(null);
	}, [selectedClipId, onClipDelete, onSelectClip]);

	const deleteSelectedAnnotation = useCallback(() => {
		if (!selectedAnnotationId || !onAnnotationDelete || !onSelectAnnotation) return;
		onAnnotationDelete(selectedAnnotationId);
		onSelectAnnotation(null);
	}, [selectedAnnotationId, onAnnotationDelete, onSelectAnnotation]);

	const deleteSelectedAudio = useCallback(() => {
		if (!selectedAudioId || !onAudioDelete || !onSelectAudio) return;
		onAudioDelete(selectedAudioId);
		onSelectAudio(null);
	}, [selectedAudioId, onAudioDelete, onSelectAudio]);

	const clearSelectedBlocks = useCallback(() => {
		onSelectZoom(null);
		onSelectClip?.(null);
		onSelectAnnotation?.(null);
		onSelectAudio?.(null);
		setSelectAllBlocksActive(false);
	}, [onSelectZoom, onSelectClip, onSelectAnnotation, onSelectAudio]);

	const hasAnyTimelineBlocks = useMemo(
		() =>
			zoomRegions.length > 0 ||
			clipRegions.length > 0 ||
			annotationRegions.length > 0 ||
			audioRegions.length > 0,
		[zoomRegions.length, clipRegions.length, annotationRegions.length, audioRegions.length],
	);

	const deleteAllBlocks = useCallback(() => {
		zoomRegions.map((r) => r.id).forEach((id) => onZoomDelete(id));
		clipRegions.map((r) => r.id).forEach((id) => onClipDelete?.(id));
		annotationRegions.map((r) => r.id).forEach((id) => onAnnotationDelete?.(id));
		audioRegions.map((r) => r.id).forEach((id) => onAudioDelete?.(id));
		clearSelectedBlocks();
		setSelectedKeyframeId(null);
	}, [
		zoomRegions,
		clipRegions,
		annotationRegions,
		audioRegions,
		onZoomDelete,
		onClipDelete,
		onAnnotationDelete,
		onAudioDelete,
		clearSelectedBlocks,
	]);

	const handleSelectZoom = useCallback(
		(id: string | null) => {
			setSelectAllBlocksActive(false);
			onSelectZoom(id);
		},
		[onSelectZoom],
	);

	const handleSelectClip = useCallback(
		(id: string | null) => {
			setSelectAllBlocksActive(false);
			onSelectClip?.(id);
		},
		[onSelectClip],
	);

	const handleSelectAnnotation = useCallback(
		(id: string | null) => {
			setSelectAllBlocksActive(false);
			onSelectAnnotation?.(id);
		},
		[onSelectAnnotation],
	);

	const handleSelectAudio = useCallback(
		(id: string | null) => {
			setSelectAllBlocksActive(false);
			onSelectAudio?.(id);
		},
		[onSelectAudio],
	);

	const cycleAnnotationsAtCurrentTime = useCallback(
		(backward = false) => {
			const overlapping = annotationRegions
				.filter((a) => currentTimeMs >= a.startMs && currentTimeMs <= a.endMs)
				.sort((a, b) => a.zIndex - b.zIndex);
			if (overlapping.length === 0) {
				return false;
			}

			if (!selectedAnnotationId || !overlapping.some((a) => a.id === selectedAnnotationId)) {
				onSelectAnnotation?.(overlapping[0].id);
				return true;
			}

			const currentIndex = overlapping.findIndex((a) => a.id === selectedAnnotationId);
			const nextIndex = backward
				? (currentIndex - 1 + overlapping.length) % overlapping.length
				: (currentIndex + 1) % overlapping.length;
			onSelectAnnotation?.(overlapping[nextIndex].id);
			return true;
		},
		[annotationRegions, currentTimeMs, selectedAnnotationId, onSelectAnnotation],
	);

	return {
		keyframes,
		selectedKeyframeId,
		setSelectedKeyframeId,
		selectAllBlocksActive,
		setSelectAllBlocksActive,
		hasAnyTimelineBlocks,
		addKeyframe,
		deleteSelectedKeyframe,
		handleKeyframeMove,
		deleteSelectedZoom,
		deleteSelectedClip,
		deleteSelectedAnnotation,
		deleteSelectedAudio,
		clearSelectedBlocks,
		deleteAllBlocks,
		handleSelectZoom,
		handleSelectClip,
		handleSelectAnnotation,
		handleSelectAudio,
		cycleAnnotationsAtCurrentTime,
		duplicateSelected,
	};
}
