import { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams, useNavigate } from 'react-router-dom';
import { uploadFilesToCloudinary } from '../utils/uploadToCloudinary';

const AdminProductEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState({
    name: '',
    description: '',
    price: '',
    stock: '',
    category: "Men's",
  });

  const [mediaFiles, setMediaFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        setLoading(true);
        setError('');
        const token = localStorage.getItem('adminToken');
        const response = await axios.get(
          `${import.meta.env.VITE_API_URL}/api/admin/products/${id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (response.data.data) {
          const p = response.data.data;
          setProduct({
            name: p.productName || '',
            description: p.description || '',
            price: p.price || '',
            stock: p.stockQuantity ?? '',
            category: p.category || "Men's",
          });
        }
      } catch (err) {
        console.error('Failed to fetch product:', err);
        setError('Failed to load product. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchProduct();
  }, [id]);

  const handleChange = (e) => {
    setProduct({ ...product, [e.target.id]: e.target.value });
  };

  const handleFileChange = (e) => {
    if (!e.target.files) return;
    const selectedFiles = Array.from(e.target.files);

    if (selectedFiles.length > 4) {
      setError('You can upload up to 4 files total (e.g., 3 images + 1 video).');
      e.target.value = '';
      setMediaFiles([]);
      return;
    }

    if (selectedFiles.length > 0 && !selectedFiles.some((f) => f.type.startsWith('image/'))) {
      setError('Please include at least 1 cover image along with any video.');
      e.target.value = '';
      setMediaFiles([]);
      return;
    }

    setError('');
    setMediaFiles(selectedFiles);
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      let uploadedUrls = [];

      // Upload new media directly to Cloudinary only if files were selected
      if (mediaFiles.length > 0) {
        uploadedUrls = await uploadFilesToCloudinary(mediaFiles);
      }

      const payload = {
        productName: product.name.trim(),
        description: product.description.trim(),
        price: Number(product.price),
        stockQuantity: Number(product.stock),
        category: product.category,
        ...(uploadedUrls.length > 0 && { productImages: uploadedUrls }),
      };

      await axios.put(
        `${import.meta.env.VITE_API_URL}/api/admin/products/${id}`,
        payload,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
          },
        }
      );

      alert('Product updated successfully!');
      navigate('/admin/inventory');
    } catch (err) {
      console.error('Failed to update:', err);
      setError(err.response?.data?.message || err.message || 'Failed to update product.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="text-center mt-20 text-gray-500">Loading product details...</div>;

  return (
    <div className="max-w-4xl mx-auto p-8 bg-white rounded-xl shadow-sm border border-gray-100 mt-10">
      <div className="mb-8">
        <button
          type="button"
          onClick={() => navigate('/admin/inventory')}
          className="inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-gray-900 mb-4 transition-colors cursor-pointer"
        >
          <span>←</span>
          <span>Back to Inventory</span>
        </button>
        <h1 className="text-2xl font-bold text-gray-900">Edit Product</h1>
        <p className="text-sm text-gray-500 mt-1">Update the details and inventory for this product.</p>
      </div>

      {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-red-600 text-sm">{error}</div>}

      <form className="space-y-6" onSubmit={handleUpdate}>
        <div>
          <label htmlFor="name" className="block text-sm font-semibold text-gray-700 mb-1">Product Name</label>
          <input type="text" id="name" value={product.name} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
        </div>

        <div>
          <label htmlFor="description" className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
          <textarea id="description" rows="5" value={product.description} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"></textarea>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="price" className="block text-sm font-semibold text-gray-700 mb-1">Price (Rs)</label>
            <input type="number" id="price" min="1" value={product.price} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
          <div>
            <label htmlFor="stock" className="block text-sm font-semibold text-gray-700 mb-1">Stock Quantity</label>
            <input type="number" id="stock" min="0" value={product.stock} onChange={handleChange} required className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="category" className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
            <select id="category" value={product.category} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none bg-white">
              <option value="Men's">Men&apos;s</option>
              <option value="Women's">Women&apos;s</option>
            </select>
          </div>

          <div>
            <label htmlFor="image" className="block text-sm font-semibold text-gray-700 mb-1">
              Product Images &amp; Video (Optional, Max 4 files)
            </label>
            <input
              type="file"
              id="image"
              accept="image/*,video/*"
              multiple
              onChange={handleFileChange}
              className="w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
            {mediaFiles.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs text-gray-500">
                {mediaFiles.map((file, idx) => (
                  <li key={idx} className="truncate">
                    {idx + 1}. {file.name} ({file.type.startsWith('video/') ? 'Video' : 'Image'})
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end space-x-4 pt-6 mt-6 border-t border-gray-100">
          <button type="button" onClick={() => navigate('/admin/inventory')} className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium focus:outline-none focus:ring-2 focus:ring-gray-200">Cancel</button>
          <button type="submit" disabled={saving} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-blue-400">
            {saving ? 'Uploading & Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminProductEdit;