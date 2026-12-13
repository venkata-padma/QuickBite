import { useEffect, useState } from "react";
import { Edit2, Plus, Trash2 } from "lucide-react";
import { foodService } from "../../services/foodService.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import Modal from "../../components/common/Modal.jsx";

export default function MenuManagement() {
  const { showToast } = useNotifications();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sortOrder, setSortOrder] = useState(0);
  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const list = await foodService.getMyCategories();
      setCategories(list);
    } catch (err) {
      showToast(err.response?.data?.message || "Create your restaurant profile first", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openModal = (cat = null) => {
    setEditing(cat);
    setName(cat?.name || "");
    setDescription(cat?.description || "");
    setSortOrder(cat?.sortOrder || 0);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await foodService.updateCategory(editing._id, { name, description, sortOrder });
        showToast("Category updated", "success");
      } else {
        await foodService.createCategory({ name, description, sortOrder });
        showToast("Category created", "success");
      }
      setModalOpen(false);
      await loadCategories();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save category", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await foodService.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c._id !== id));
      showToast("Category deleted", "info");
    } catch (err) {
      showToast(err.response?.data?.message || "Cannot delete category", "error");
    }
  };

  if (loading) return <Loader label="Loading menu categories..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-charcoal">Menu Categories</h1>
          <p className="text-sm text-muted">Organize your menu into clear sections</p>
        </div>
        <Button onClick={() => openModal()}>
          <Plus className="w-4 h-4" /> Add Category
        </Button>
      </div>

      <div className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="bg-cream border-b border-border text-xs uppercase text-muted">
            <tr>
              <th className="px-5 py-3.5">Category</th>
              <th className="px-5 py-3.5">Description</th>
              <th className="px-5 py-3.5">Order</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-5 py-8 text-center text-muted">
                  No categories yet. Add your first category (e.g. Starters, Mains, Desserts).
                </td>
              </tr>
            ) : (
              categories.map((cat) => (
                <tr key={cat._id}>
                  <td className="px-5 py-3.5 font-semibold text-charcoal">{cat.name}</td>
                  <td className="px-5 py-3.5 text-muted">{cat.description || "—"}</td>
                  <td className="px-5 py-3.5 text-charcoal">{cat.sortOrder}</td>
                  <td className="px-5 py-3.5 text-right space-x-2">
                    <button
                      type="button"
                      onClick={() => openModal(cat)}
                      className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-cream"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat._id)}
                      className="p-1.5 rounded-lg text-muted hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Category" : "Create Category"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Category Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Signature Biryanis"
            required
          />
          <Input
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional short note"
          />
          <Input
            label="Display Order"
            type="number"
            value={sortOrder}
            onChange={(e) => setSortOrder(Number(e.target.value))}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Category
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
