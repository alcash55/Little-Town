export interface LightboxImage {
  /** Full-size image, shown in the lightbox. */
  src: string;
  /** Small image for the 96 px thumbnail. Falls back to `src` when absent. */
  thumbSrc?: string;
  alt: string;
}
