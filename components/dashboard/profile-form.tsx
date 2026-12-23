
"use client";

import { useState } from "react";

type ProfileFormProps = {
  initialFullName: string;
};

export function ProfileForm({ initialFullName }: ProfileFormProps) {
  const [fullName, setFullName] = useState(initialFullName);
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ fullName }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Profile update failed.");
        return;
      }

      setFullName(data.customer.fullName);
      setMessage(data.message || "Profile updated successfully.");
      setIsEditing(false);
    } catch {
      setError("Unable to connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleCancel() {
    setFullName(initialFullName);
    setIsEditing(false);
    setMessage("");
    setError("");
  }

  return (
    <div className="profile-form">
      {!isEditing ? (
        <div className="profile-view">
          <div className="profile-field-copy">
            <span className="profile-label">Full name</span>
            <strong className="profile-value">{fullName}</strong>
          </div>

          <button
            type="button"
            className="profile-edit-button"
            onClick={() => {
              setIsEditing(true);
              setMessage("");
              setError("");
            }}
          >
            Edit profile
          </button>
        </div>
      ) : (
        <form className="profile-edit-form" onSubmit={handleSubmit}>
          <div className="profile-edit-field">
            <label htmlFor="profile-full-name">Full name</label>

            <input
              id="profile-full-name"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              maxLength={150}
              required
            />
          </div>

          <div className="profile-form-actions">
            <button
              type="submit"
              className="profile-save-button"
              disabled={loading}
            >
              {loading ? "Saving..." : "Save changes"}
            </button>

            <button
              type="button"
              className="profile-cancel-button"
              onClick={handleCancel}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {message && <p className="profile-success">{message}</p>}
      {error && <p className="profile-error">{error}</p>}
    </div>
  );
}
