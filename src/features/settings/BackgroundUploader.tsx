"use client";

import { useCallback, useEffect, useRef, useState, type ChangeEvent } from "react";

import {
  MAX_CUSTOM_IMAGES,
  MAX_IMAGE_BYTES,
  processImage,
  type ImageValidationError,
} from "@/lib/security/image";
import {
  deleteImage,
  listImages,
  saveImage,
  type StoredImage,
} from "@/lib/storage/images";
import { interpolate } from "@/lib/i18n";
import { useI18n } from "@/lib/i18n/provider";
import { useActions, useAppSelector } from "@/lib/store/provider";

interface Thumbnail {
  id: string;
  url: string;
}

/**
 * Gestión de los fondos propios.
 *
 * Cada archivo pasa por `processImage`, que comprueba la firma real del
 * archivo, lo reescala y lo vuelve a codificar. Lo que acaba en IndexedDB es un
 * WebP nuevo generado en el propio dispositivo, nunca el archivo tal cual.
 */
export function BackgroundUploader() {
  const { t } = useI18n();
  const actions = useActions();
  const backgroundId = useAppSelector((state) => state.appearance.backgroundId);

  const [thumbnails, setThumbnails] = useState<Thumbnail[]>([]);
  const [error, setError] = useState<ImageValidationError | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Los object URLs se guardan en una ref para poder revocarlos todos al salir:
  // sin eso, cada visita al panel filtraría un blob por imagen.
  const urlsRef = useRef<string[]>([]);

  const refresh = useCallback(async () => {
    const images = await listImages();

    for (const url of urlsRef.current) URL.revokeObjectURL(url);
    urlsRef.current = [];

    const next = images.map((image: StoredImage) => {
      const url = URL.createObjectURL(image.blob);
      urlsRef.current.push(url);
      return { id: image.id, url };
    });

    setThumbnails(next);
  }, []);

  useEffect(() => {
    void refresh();
    return () => {
      for (const url of urlsRef.current) URL.revokeObjectURL(url);
      urlsRef.current = [];
    };
  }, [refresh]);

  async function handleFiles(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const files = Array.from(event.target.files ?? []);
    if (files.length === 0) return;

    setBusy(true);
    setError(null);

    for (const file of files) {
      const current = await listImages();
      if (current.length >= MAX_CUSTOM_IMAGES) {
        setError("processing-error");
        break;
      }

      const result = await processImage(file);
      if (!result.ok) {
        setError(result.error);
        continue;
      }

      const id = crypto.randomUUID();
      const saved = await saveImage({
        id,
        blob: result.image.blob,
        width: result.image.width,
        height: result.image.height,
        createdAt: Date.now(),
      });

      // La última imagen subida se selecciona automáticamente: es lo que la
      // gente espera después de elegir un archivo.
      if (saved) actions.updateAppearance({ backgroundId: `custom:${id}` });
    }

    await refresh();
    setBusy(false);
    if (inputRef.current !== null) inputRef.current.value = "";
  }

  async function handleDelete(id: string): Promise<void> {
    await deleteImage(id);
    if (backgroundId === `custom:${id}`) {
      actions.updateAppearance({ backgroundId: "sumi-dawn" });
    }
    await refresh();
  }

  const errorMessage =
    error === null
      ? null
      : error === "invalid-type"
        ? t.background.invalidType
        : error === "too-large"
          ? t.background.tooLarge
          : t.background.processingError;

  return (
    <div className="space-y-2 pt-1">
      <p className="eyebrow flex items-center justify-between">
        {t.background.custom}
        <span className="normal-case tracking-normal">
          {interpolate(t.background.slotsUsed, {
            used: thumbnails.length,
            max: MAX_CUSTOM_IMAGES,
          })}
        </span>
      </p>

      {thumbnails.length > 0 && (
        <div className="grid grid-cols-4 gap-1.5">
          {thumbnails.map((thumbnail) => {
            const selected = backgroundId === `custom:${thumbnail.id}`;
            return (
              <div key={thumbnail.id} className="group relative">
                <button
                  onClick={() => {
                    actions.updateAppearance({
                      backgroundId: `custom:${thumbnail.id}`,
                    });
                  }}
                  aria-pressed={selected}
                  className={`block h-12 w-full overflow-hidden rounded-[2px] border transition-all ${
                    selected
                      ? "border-[var(--accent)] ring-1 ring-[color-mix(in_oklab,var(--accent)_45%,transparent)]"
                      : "border-[var(--paper-edge)] hover:border-[var(--paper-light)]"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- blob: local */}
                  <img
                    src={thumbnail.url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </button>
                <button
                  onClick={() => {
                    void handleDelete(thumbnail.id);
                  }}
                  aria-label={t.background.remove}
                  title={t.background.remove}
                  className="absolute -top-1 -right-1 grid h-4 w-4 place-items-center rounded-full bg-[var(--color-ink-900)] text-[var(--text-faint)] opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 hover:text-[var(--color-shu-bright)]"
                >
                  <svg
                    viewBox="0 0 10 10"
                    className="h-2 w-2"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M2 2l6 6M8 2l-6 6" />
                  </svg>
                </button>
              </div>
            );
          })}
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        onChange={(event) => {
          void handleFiles(event);
        }}
        className="hidden"
        id="background-upload"
      />
      <label
        htmlFor="background-upload"
        className={`block cursor-pointer rounded-[2px] border border-dashed border-[var(--paper-edge)] py-2 text-center text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text-strong)] ${
          busy ? "pointer-events-none opacity-50" : ""
        }`}
      >
        {busy ? t.common.loading : t.background.upload}
      </label>

      <p className="text-[0.6875rem] leading-relaxed text-[var(--text-faint)]">
        {interpolate(t.background.uploadHint, {
          max: MAX_CUSTOM_IMAGES,
          size: Math.round(MAX_IMAGE_BYTES / 1024 / 1024),
        })}
        <span className="mt-0.5 block">{t.background.privacy}</span>
      </p>

      {errorMessage !== null && (
        <p role="alert" className="text-[0.6875rem] text-[var(--color-shu-bright)]">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
