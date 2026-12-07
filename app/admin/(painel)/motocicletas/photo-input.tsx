"use client";

import { imageFormats, imageMaxBytes } from "./data";

export function MotorcyclePhotoInput() {
  return (
    <input
      name="file"
      type="file"
      accept={Object.keys(imageFormats).join(",")}
      onChange={(event) => {
        const input = event.currentTarget;
        const file = input.files?.[0];
        const invalid = file && (file.size > imageMaxBytes || !Object.hasOwn(imageFormats, file.type));
        input.setCustomValidity(invalid ? "Escolha um arquivo JPG, PNG, WebP ou AVIF de até 4 MB." : "");
      }}
    />
  );
}
