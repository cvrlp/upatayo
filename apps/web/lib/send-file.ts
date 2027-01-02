import { NotAdded } from "./upload-list";

export function sendFile<Saved>(
  address: string,
  file: File,
  onProgress: (share: number) => void,
) {
  return new Promise<Saved>((resolve, reject) => {
    const form = new FormData();
    form.set("file", file);

    const request = new XMLHttpRequest();
    request.open("POST", address);
    request.responseType = "json";
    request.upload.onprogress = ({ loaded, total }) =>
      onProgress(loaded / total);
    request.onerror = () =>
      reject(new NotAdded("Check your connection and try again.", true));
    request.onload = () => {
      const { status, response } = request;
      if (status === 201) return resolve(response);
      const message = response?.message ?? "This could not be added.";
      reject(new NotAdded(message, status !== 400 && status !== 413));
    };
    request.send(form);
  });
}
