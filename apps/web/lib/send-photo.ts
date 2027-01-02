import type { PhotoResponse } from "@upatayo/api-client";
import { PhotoNotAdded } from "./photo-list";

export function sendPhoto(
  homeId: string,
  file: File,
  onProgress: (share: number) => void,
) {
  return new Promise<PhotoResponse>((resolve, reject) => {
    const form = new FormData();
    form.set("file", file);

    const request = new XMLHttpRequest();
    request.open("POST", `/api/uploads/homes/${homeId}/photos`);
    request.responseType = "json";
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(loaded / total);
    request.onerror = () =>
      reject(new PhotoNotAdded("Check your connection and try again.", true));
    request.onload = () => {
      const { status, response } = request;
      if (status === 201) return resolve(response);
      const message = response?.message ?? "This photo could not be added.";
      reject(new PhotoNotAdded(message, status !== 400 && status !== 413));
    };
    request.send(form);
  });
}
