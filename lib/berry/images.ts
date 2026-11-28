export function readImages(files: FileList | File[], max = 3) {
  const list = Array.from(files).slice(0, max);
  return Promise.all(
    list.map(
      (file) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const image = new Image();
            image.onload = () => {
              const scale = Math.min(1, 480 / Math.max(image.width, image.height));
              const canvas = document.createElement("canvas");
              canvas.width = image.width * scale;
              canvas.height = image.height * scale;
              canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
              resolve(canvas.toDataURL("image/jpeg", 0.7));
            };
            image.onerror = () => resolve("");
            image.src = String(reader.result);
          };
          reader.readAsDataURL(file);
        }),
    ),
  ).then((images) => images.filter(Boolean));
}
