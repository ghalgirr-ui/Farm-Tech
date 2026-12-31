const { createClientError } = require("./clientError");

const MAX_IMAGE_COUNT = 3;
const MAX_IMAGE_SIZE_BYTES = 200 * 1024;
const MAX_TOTAL_IMAGE_SIZE_BYTES = 600 * 1024;
const MAX_BASE64_LENGTH = 4 * Math.ceil(MAX_IMAGE_SIZE_BYTES / 3);
const IMAGE_SIGNATURES = {
  "image/jpeg": (buffer) =>
    buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff,
  "image/png": (buffer) =>
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  "image/webp": (buffer) =>
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
};
const IMAGE_DATA_URL_PATTERN = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]*={0,2})$/;

const invalidImage = () =>
  createClientError("Each new image must be a valid JPEG, PNG or WebP Data URL.", 400);

const decodeImageDataUrl = (image) => {
  const match = IMAGE_DATA_URL_PATTERN.exec(image);
  if (!match) {
    throw invalidImage();
  }

  const [, mimeType, base64] = match;
  if (!base64 || base64.length % 4 !== 0 || base64.length > MAX_BASE64_LENGTH) {
    if (base64.length > MAX_BASE64_LENGTH) {
      throw createClientError("Each image must be no larger than 200 KB.", 400);
    }
    throw invalidImage();
  }

  let decoded;
  try {
    decoded = Buffer.from(base64, "base64");
  } catch {
    throw invalidImage();
  }

  if (!decoded.length || decoded.toString("base64") !== base64) {
    throw invalidImage();
  }
  if (decoded.length > MAX_IMAGE_SIZE_BYTES) {
    throw createClientError("Each image must be no larger than 200 KB.", 400);
  }
  if (!IMAGE_SIGNATURES[mimeType](decoded)) {
    throw createClientError("Image content does not match its declared format.", 400);
  }

  return decoded.length;
};

const getLegacyDataUrlSize = (image) => {
  const match = /^data:[^,]+;base64,([A-Za-z0-9+/]+={0,2})$/.exec(image);
  if (!match || match[1].length % 4 !== 0) {
    return 0;
  }

  const padding = match[1].endsWith("==") ? 2 : match[1].endsWith("=") ? 1 : 0;
  return (match[1].length / 4) * 3 - padding;
};

const validateProductImages = (images, existingImages = []) => {
  if (!Array.isArray(images) || images.some((image) => typeof image !== "string")) {
    throw createClientError("Images must be provided as a list of strings.", 400);
  }

  const unchangedImages = new Map();
  for (const image of existingImages) {
    unchangedImages.set(image, (unchangedImages.get(image) || 0) + 1);
  }

  let newImageSize = 0;
  let unchangedImageSize = 0;
  let hasNewImages = false;
  for (const image of images) {
    const unchangedCount = unchangedImages.get(image) || 0;
    if (unchangedCount > 0) {
      unchangedImages.set(image, unchangedCount - 1);
      unchangedImageSize += getLegacyDataUrlSize(image);
      continue;
    }

    hasNewImages = true;
    newImageSize += decodeImageDataUrl(image);
  }

  const totalImageSize = unchangedImageSize + newImageSize;
  if (
    newImageSize > MAX_TOTAL_IMAGE_SIZE_BYTES ||
    (hasNewImages && totalImageSize > MAX_TOTAL_IMAGE_SIZE_BYTES)
  ) {
    throw createClientError("Combined image data must not exceed 600 KB.", 400);
  }
  if (images.length > MAX_IMAGE_COUNT) {
    throw createClientError("A listing can include no more than 3 images.", 400);
  }

  return images;
};

module.exports = {
  MAX_IMAGE_COUNT,
  MAX_IMAGE_SIZE_BYTES,
  MAX_TOTAL_IMAGE_SIZE_BYTES,
  validateProductImages
};
