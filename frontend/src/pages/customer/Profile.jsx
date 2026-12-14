import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { LogOut, MapPin, Plus, Trash2, Upload, User } from "lucide-react";
import { authService } from "../../services/authService.js";
import { addressSchema } from "../../utils/validation.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import Modal from "../../components/common/Modal.jsx";

export default function Profile() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useNotifications();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: { label: "Home", isDefault: false },
  });

  useEffect(() => {
    authService
      .getAddresses()
      .then(setAddresses)
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({ name, phone });
      setUser(res.user);
      showToast("Profile updated successfully", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Update failed", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAvatarUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await authService.uploadAvatar(file);
      setUser(res.user);
      showToast("Profile picture uploaded", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Upload failed", "error");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleAddAddress = async (values) => {
    try {
      const created = await authService.createAddress(values);
      setAddresses((prev) => [created, ...prev]);
      setModalOpen(false);
      reset();
      showToast("Address added", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to add address", "error");
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await authService.deleteAddress(id);
      setAddresses((prev) => prev.filter((a) => a._id !== id));
      showToast("Address removed", "info");
    } catch {
      showToast("Failed to delete address", "error");
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-heading text-3xl font-bold text-charcoal">My Profile</h1>
        <Button variant="outline" size="sm" onClick={handleLogout}>
          <LogOut className="w-4 h-4 text-primary" />
          Sign Out
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-border rounded-2xl p-6 shadow-sm space-y-5">
          <div className="flex items-center gap-4">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="w-16 h-16 rounded-2xl object-cover border border-border"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-cream border border-border flex items-center justify-center text-primary">
                <User className="w-7 h-7" />
              </div>
            )}
            <div>
              <p className="font-heading text-lg font-bold text-charcoal">{user?.name}</p>
              <p className="text-xs text-muted">{user?.email}</p>
              <label className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-primary cursor-pointer hover:underline">
                <Upload className="w-3.5 h-3.5" />
                {uploadingAvatar ? "Uploading..." : "Change Photo"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <Input
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Phone Number"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Button type="submit" loading={savingProfile} className="w-full">
              Save Changes
            </Button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-border rounded-2xl p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              <h2 className="font-heading text-lg font-bold text-charcoal">
                Saved Delivery Addresses
              </h2>
            </div>
            <Button size="sm" variant="outline" onClick={() => setModalOpen(true)}>
              <Plus className="w-4 h-4" />
              New Address
            </Button>
          </div>

          {addresses.length === 0 ? (
            <p className="text-sm text-muted">No saved addresses yet.</p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr._id}
                  className="p-4 rounded-xl border border-border bg-cream/40 flex items-start justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-primary">
                      {addr.label} {addr.isDefault ? "• Default" : ""}
                    </span>
                    <p className="text-sm font-semibold text-charcoal mt-0.5">{addr.fullName}</p>
                    <p className="text-xs text-muted mt-1">
                      {addr.street}
                      {addr.apartment ? `, ${addr.apartment}` : ""}, {addr.city}, {addr.state} -{" "}
                      {addr.postalCode}
                    </p>
                    <p className="text-xs text-charcoal mt-1">Phone: {addr.phone}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteAddress(addr._id)}
                    className="p-1.5 rounded-lg text-muted hover:text-red-600"
                    aria-label="Delete address"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Delivery Address"
      >
        <form onSubmit={handleSubmit(handleAddAddress)} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Label" placeholder="Home / Work" error={errors.label?.message} {...register("label")} />
            <Input label="Phone" error={errors.phone?.message} {...register("phone")} />
          </div>
          <Input label="Full Name" error={errors.fullName?.message} {...register("fullName")} />
          <Input label="Street" error={errors.street?.message} {...register("street")} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Apartment" {...register("apartment")} />
            <Input label="Landmark" {...register("landmark")} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Input label="City" error={errors.city?.message} {...register("city")} />
            <Input label="State" error={errors.state?.message} {...register("state")} />
            <Input label="Postal Code" error={errors.postalCode?.message} {...register("postalCode")} />
          </div>
          <label className="flex items-center gap-2 text-sm text-charcoal pt-1">
            <input type="checkbox" className="accent-primary" {...register("isDefault")} />
            Set as default address
          </label>
          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Save Address
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
