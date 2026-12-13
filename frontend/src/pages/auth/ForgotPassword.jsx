import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { forgotPasswordSchema } from "../../utils/validation.js";
import { authService } from "../../services/authService.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";

export default function ForgotPassword() {
  const { showToast } = useNotifications();
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [step, setStep] = useState("request");
  const [submittingReset, setSubmittingReset] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
  });

  const onRequestReset = async ({ email }) => {
    try {
      const res = await authService.forgotPassword(email);
      if (res?.resetToken) {
        setResetToken(res.resetToken);
      }
      setStep("reset");
      showToast("Reset request submitted. Enter your token and new password.", "info");
    } catch (err) {
      showToast(err.response?.data?.message || "Request failed", "error");
    }
  };

  const onResetPassword = async (e) => {
    e.preventDefault();
    setSubmittingReset(true);
    try {
      await authService.resetPassword({ token: resetToken, password: newPassword });
      showToast("Password updated! You can sign in now.", "success");
      setStep("done");
    } catch (err) {
      showToast(err.response?.data?.message || "Invalid or expired token", "error");
    } finally {
      setSubmittingReset(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-cream">
      <div className="w-full max-w-md bg-white border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
        <h1 className="font-heading text-xl font-bold text-charcoal mb-2">Reset Password</h1>
        <p className="text-sm text-muted mb-6">
          Recover access to your QuickBite account.
        </p>

        {step === "request" && (
          <form onSubmit={handleSubmit(onRequestReset)} className="space-y-4">
            <Input
              label="Account Email"
              type="email"
              placeholder="you@example.com"
              error={errors.email?.message}
              {...register("email")}
            />
            <Button type="submit" className="w-full" loading={isSubmitting}>
              Send Reset Instructions
            </Button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={onResetPassword} className="space-y-4">
            <Input
              label="Reset Token"
              value={resetToken}
              onChange={(e) => setResetToken(e.target.value)}
              placeholder="Paste reset token"
              required
            />
            <Input
              label="New Password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="At least 6 characters"
              minLength={6}
              required
            />
            <Button type="submit" className="w-full" loading={submittingReset}>
              Update Password
            </Button>
          </form>
        )}

        {step === "done" && (
          <div className="text-center space-y-4">
            <p className="text-sm text-success font-medium">
              Your password has been updated successfully.
            </p>
            <Link to="/login">
              <Button className="w-full">Go to Sign In</Button>
            </Link>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-muted">
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
