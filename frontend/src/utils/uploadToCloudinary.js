export const uploadFilesToCloudinary = async (files) => {
  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || 'zlpy3u0u';
  const uploadPreset = 'watchvault_products';

  const uploadPromises = Array.from(files).map(async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', uploadPreset);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error?.message || 'Cloudinary upload failed');
    }

    const data = await response.json();
    return data.secure_url;
  });

  // Uploads all selected images and videos simultaneously and returns an array of HTTPS URLs
  return Promise.all(uploadPromises);
};