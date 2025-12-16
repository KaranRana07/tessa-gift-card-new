/**
 * Personal Wishlist Management Page for Benefactors
 * Allows benefactors to manage their own personal wishlist
 */
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Plus, Edit2, Trash2, ExternalLink, Loader2 } from "lucide-react";
import Header from "../components/Header";
import Footer from "../components/Footer";
import { useAppContext } from "../App";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://backend.withregards.com/api/v1';

interface WishlistItem {
  id: number;
  user_id?: number;
  title: string;
  description?: string;
  product_link?: string;
  product_image_url?: string;
  priority: number;
  created_at: string;
  updated_at: string;
}

export default function Wishlist() {
  const { user } = useAppContext();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<WishlistItem | null>(null);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    product_link: "",
    product_image_url: "",
    priority: 0,
  });
  const [submitting, setSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('access_token');
    if (!token || !user) {
      navigate("/login");
      return;
    }

    // Load personal wishlist
    loadWishlist();
  }, [user, navigate]);

  const loadWishlist = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_BASE_URL}/benefactor/wishlist`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to load wishlist");
      }

      const data = await response.json();
      setItems(data);
    } catch (err: any) {
      console.error("Error loading wishlist:", err);
      toast.error("Failed to load wishlist");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.title.trim()) {
      toast.error("Please enter a title");
      return;
    }

    try {
      setSubmitting(true);
      const token = localStorage.getItem('access_token');
      const url = editingItem
        ? `${API_BASE_URL}/benefactor/wishlist/${editingItem.id}`
        : `${API_BASE_URL}/benefactor/wishlist`;
      const method = editingItem ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail || "Failed to save wishlist item");
      }

      toast.success(editingItem ? "Wishlist item updated!" : "Wishlist item added!");
      setShowForm(false);
      setEditingItem(null);
      setFormData({
        title: "",
        description: "",
        product_link: "",
        product_image_url: "",
        priority: 0,
      });
      loadWishlist();
    } catch (err: any) {
      console.error("Error saving wishlist item:", err);
      toast.error(err.message || "Failed to save wishlist item");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEdit = (item: WishlistItem) => {
    setEditingItem(item);
    setFormData({
      title: item.title,
      description: item.description || "",
      product_link: item.product_link || "",
      product_image_url: item.product_image_url || "",
      priority: item.priority,
    });
    setShowForm(true);
  };

  const handleDelete = async (id: number) => {
    try {
      const token = localStorage.getItem('access_token');
      const response = await fetch(`${API_BASE_URL}/benefactor/wishlist/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        throw new Error("Failed to delete wishlist item");
      }

      toast.success("Wishlist item deleted!");
      setDeleteId(null);
      loadWishlist();
    } catch (err: any) {
      console.error("Error deleting wishlist item:", err);
      toast.error("Failed to delete wishlist item");
    }
  };

  if (loading) {
    return (
      <>
        <Header />
        <main className="min-h-screen bg-[#F6F2F0] flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#9D3567]" />
        </main>
        <Footer />
      </>
    );
  }

  const sortedItems = [...items].sort((a, b) => {
    // Sort by priority (high first), then by creation date
    if (b.priority !== a.priority) {
      return b.priority - a.priority;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return (
    <>
      <Header />
      <main className="min-h-screen bg-[#F6F2F0] py-16">
        <div className="max-w-[954px] mx-auto px-4">
          <div className="flex justify-between items-center mb-8">
            <h1 className="text-3xl font-lora font-semibold text-[#322D29]">
              My Wishlist
            </h1>
            <button
              onClick={() => {
                setShowForm(true);
                setEditingItem(null);
                setFormData({
                  title: "",
                  description: "",
                  product_link: "",
                  product_image_url: "",
                  priority: 0,
                });
              }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
            >
              <Plus className="w-5 h-5" />
              Add Item
            </button>
          </div>

          {/* Wishlist Items */}
          {sortedItems.length === 0 && !showForm ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <p className="text-[#322D29] font-hellix mb-4">
                Your wishlist is empty. Add items to help your benefactors find the perfect gifts!
              </p>
              <button
                onClick={() => {
                  setShowForm(true);
                  setEditingItem(null);
                  setFormData({
                    title: "",
                    description: "",
                    product_link: "",
                    product_image_url: "",
                    priority: 0,
                  });
                }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors"
              >
                <Plus className="w-5 h-5" />
                Add Your First Item
              </button>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-6">
              {sortedItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-lg shadow-sm p-6 hover:shadow-md transition-shadow flex flex-col h-full"
                >
                  {item.product_image_url && (
                    <img
                      src={item.product_image_url}
                      alt={item.title}
                      className="w-full h-48 object-cover rounded-lg mb-4"
                    />
                  )}
                  <div className="flex items-start justify-between mb-2">
                    <h3 className="text-lg font-lora font-semibold text-[#322D29] flex-1">
                      {item.title}
                    </h3>
                    {item.priority === 1 && (
                      <span className="ml-2 px-2 py-1 bg-[#9D3567] text-white text-xs font-hellix font-semibold rounded">
                        High Priority
                      </span>
                    )}
                  </div>
                  {item.description && (
                    <p className="text-[#322D29] font-hellix text-sm mb-4 line-clamp-2">
                      {item.description}
                    </p>
                  )}
                  {item.product_link && (
                    <a
                      href={item.product_link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 text-[#9D3567] font-hellix text-sm hover:underline mb-4"
                    >
                      View Product <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                  <div className="flex gap-2 mt-auto pt-4">
                    <button
                      onClick={() => handleEdit(item)}
                      className="flex-1 px-4 py-2 border border-[#9D3567] text-[#9D3567] rounded-lg font-hellix font-semibold hover:bg-[#9D3567]/5 transition-colors flex items-center justify-center gap-2"
                    >
                      <Edit2 className="w-4 h-4" />
                      Edit
                    </button>
                    <button
                      onClick={() => setDeleteId(item.id)}
                      className="flex-1 px-4 py-2 border border-red-500 text-red-500 rounded-lg font-hellix font-semibold hover:bg-red-50 transition-colors flex items-center justify-center gap-2"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Add/Edit Form Modal */}
          {showForm && (
            <div 
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setShowForm(false);
                  setEditingItem(null);
                  setFormData({
                    title: "",
                    description: "",
                    product_link: "",
                    product_image_url: "",
                    priority: 0,
                  });
                }
              }}
            >
              <div 
                className="bg-white rounded-lg shadow-xl max-w-2xl w-full p-8 my-8"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-lora font-semibold text-[#322D29]">
                    {editingItem ? "Edit Wishlist Item" : "Add Wishlist Item"}
                  </h2>
                  <button
                    onClick={() => {
                      setShowForm(false);
                      setEditingItem(null);
                      setFormData({
                        title: "",
                        description: "",
                        product_link: "",
                        product_image_url: "",
                        priority: 0,
                      });
                    }}
                    className="text-[#999] hover:text-[#322D29] transition-colors"
                  >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
                <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-lora font-medium text-[#322D29] mb-2">
                    Title <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Apple AirPods Pro"
                    required
                    className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                  />
                </div>

                <div>
                  <label className="block text-sm font-lora font-medium text-[#322D29] mb-2">
                    Description
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Describe the product or why you want it..."
                    rows={4}
                    className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                  />
                </div>

                <div>
                  <label className="block text-sm font-lora font-medium text-[#322D29] mb-2">
                    Product Link
                  </label>
                  <input
                    type="url"
                    value={formData.product_link}
                    onChange={(e) => setFormData({ ...formData, product_link: e.target.value })}
                    placeholder="https://www.amazon.com/..."
                    className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                  />
                </div>

                <div>
                  <label className="block text-sm font-lora font-medium text-[#322D29] mb-2">
                    Image URL (optional)
                  </label>
                  <input
                    type="url"
                    value={formData.product_image_url}
                    onChange={(e) => setFormData({ ...formData, product_image_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                  />
                </div>

                <div>
                  <label className="block text-sm font-lora font-medium text-[#322D29] mb-2">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-[#E9EAEB] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9D3567] font-hellix"
                  >
                    <option value={-1}>Low</option>
                    <option value={0}>Normal</option>
                    <option value={1}>High</option>
                  </select>
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-3 bg-[#9D3567] text-white rounded-lg font-hellix font-semibold hover:bg-[#8B2F5C] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      editingItem ? "Update" : "Add Item"
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingItem(null);
                      setFormData({
                        title: "",
                        description: "",
                        product_link: "",
                        product_image_url: "",
                        priority: 0,
                      });
                    }}
                    className="px-6 py-3 border border-[#9D3567] text-[#9D3567] rounded-lg font-hellix font-semibold hover:bg-[#9D3567]/5 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
                </form>
              </div>
            </div>
          )}

        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md p-8">
            <h2 className="text-2xl font-lora font-semibold text-[#322D29] mb-2">
              Delete Wishlist Item?
            </h2>
            <p className="text-[#322D29] mb-8 font-hellix">
              This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 px-4 py-2 border border-[#9D3567] rounded text-[#9D3567] hover:bg-[#9D3567]/5 transition-colors font-hellix font-semibold"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteId!)}
                className="flex-1 px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 transition-colors font-hellix font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <Footer />
    </>
  );
}

