import { api } from './api';

interface Vehicle {
  id: string;
  user_id: number;
  brand: string;
  model: string;
  body_type: string;
  transmission: string;
  engine_type?: string;
  chassis_number: string;
  plate_number: string;
  image: string;
  image_url?: string | null;
  status: string;
  price?: number | string | null;
  created_at?: string;
}

/**
 * Fetches the list of vehicles
 * @param params - Optional query parameters (e.g., status, page)
 */
export const getVehicles = async (params = {}) => {
  try {
    const response = await api.get<{ data: Vehicle[] }>('/vehicles', {
      params,
    });
    return response.data;
  } catch (error) {
    console.error('Error fetching vehicles:', error);
    throw error; // Re-throw so the UI layer can handle it (e.g., show a toast)
  }
};

export const getVehicleDetails = async (id: string | number): Promise<Vehicle> => {
  const response = await api.get<Vehicle>(`/vehicles/${id}`);
  return response.data;
};

export const registerVehicle = async (formData: any, imageUri: string | null) => {
  const data = new FormData();

  // 1. Append all text fields
  Object.keys(formData).forEach((key) => {
    if (key === 'service_ids' && Array.isArray(formData[key])) {
      formData[key].forEach((id: any) => data.append('service_ids[]', id));
    } else if (key === 'service_items' && typeof formData[key] === 'object' && formData[key] !== null) {
      // Serialize nested object for PHP (e.g. service_items[1][] = 2)
      Object.keys(formData[key]).forEach((serviceId) => {
        const itemIds = formData[key][serviceId];
        if (Array.isArray(itemIds)) {
          itemIds.forEach((itemId) => {
            data.append(`service_items[${serviceId}][]`, String(itemId));
          });
        }
      });
    } else if (key !== 'image') {
      data.append(key, formData[key]);
    }
  });

  // 2. Append the image
  if (imageUri) {
    const filename = imageUri.split('/').pop() || 'vehicle.jpg';
    const match = /\.(\w+)$/.exec(filename);
    const ext = match ? match[1] : 'jpg';
    const type = `image/${ext === 'jpg' ? 'jpeg' : ext}`;

    data.append('image', {
      uri: imageUri,
      name: filename,
      type: type,
    } as any);
  }

  // 3. Send request with transformRequest
  return await api.post('/vehicles', data, {
    headers: {
      // Do NOT set Content-Type here. 
      // Axios needs to set it automatically to include the boundary.
    },
    transformRequest: (data) => {
      // Returning the FormData object directly tells Axios
      // to handle the multipart boundary correctly.
      return data;
    },
  });
};