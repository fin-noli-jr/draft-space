'use client';

import type { ProjectDocument } from '@/types';
import { parseAndValidateProjectJson } from './urlShare';

function sanitizeFilename(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'draftspace-plan'
  );
}

function triggerDownload(href: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = href;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
}

export function exportProjectJson(doc: ProjectDocument): void {
  const json = JSON.stringify(doc, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    triggerDownload(url, `${sanitizeFilename(doc.name)}.draftspace.json`);
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function importProjectJsonFile(file: File): Promise<ProjectDocument> {
  const text = await file.text();
  return parseAndValidateProjectJson(text);
}

export function queryBlueprintSvg(): SVGSVGElement | null {
  if (typeof document === 'undefined') return null;
  return document.querySelector<SVGSVGElement>('[data-draftspace-blueprint="true"]');
}

export function queryViewport3DCanvas(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  return document.querySelector<HTMLCanvasElement>('[data-draftspace-viewport3d="true"] canvas');
}

function prepareSvgMarkup(svgEl: SVGSVGElement): { markup: string; width: number; height: number } {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  if (!clone.getAttribute('xmlns')) {
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  }
  if (!clone.getAttribute('xmlns:xlink')) {
    clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');
  }

  const rect = svgEl.getBoundingClientRect();
  const width = Math.max(800, Math.round(rect.width || 1200));
  const height = Math.max(600, Math.round(rect.height || 800));
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));

  // Ensure crisp white/slate background so exported SVG/PNG isn't transparent black in viewers
  const viewBox = clone.getAttribute('viewBox');
  if (viewBox) {
    const parts = viewBox.split(/[\s,]+/).map(Number);
    if (parts.length === 4 && parts.every(Number.isFinite)) {
      const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      bgRect.setAttribute('x', String(parts[0]));
      bgRect.setAttribute('y', String(parts[1]));
      bgRect.setAttribute('width', String(parts[2]));
      bgRect.setAttribute('height', String(parts[3]));
      bgRect.setAttribute('fill', '#F8FAFC');
      clone.insertBefore(bgRect, clone.firstChild);
    }
  }

  const serializer = new XMLSerializer();
  return { markup: serializer.serializeToString(clone), width, height };
}

export function exportSvgElement(svgEl: SVGSVGElement, filename = 'draftspace-floorplan'): boolean {
  const { markup } = prepareSvgMarkup(svgEl);
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  try {
    const outName = filename.endsWith('.svg') ? filename : `${sanitizeFilename(filename)}.svg`;
    triggerDownload(url, outName);
    return true;
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export async function exportSvgAsPng(
  svgEl: SVGSVGElement,
  filename = 'draftspace-floorplan',
  scale = 2,
): Promise<boolean> {
  const { markup, width, height } = prepareSvgMarkup(svgEl);
  const blob = new Blob([markup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('Failed to rasterize SVG floorplan'));
      image.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const pngUrl = canvas.toDataURL('image/png');
    const outName = filename.endsWith('.png') ? filename : `${sanitizeFilename(filename)}.png`;
    triggerDownload(pngUrl, outName);
    return true;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function captureCanvasPng(canvasEl: HTMLCanvasElement, filename = 'draftspace-3d'): boolean {
  try {
    const dataUrl = canvasEl.toDataURL('image/png');
    const outName = filename.endsWith('.png') ? filename : `${sanitizeFilename(filename)}.png`;
    triggerDownload(dataUrl, outName);
    return true;
  } catch (err) {
    console.warn('[DraftSpace] Failed to capture 3D canvas screenshot:', err);
    return false;
  }
}
