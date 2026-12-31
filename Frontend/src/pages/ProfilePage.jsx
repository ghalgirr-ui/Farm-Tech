import { useEffect, useState } from "react";
import Button from "../components/common/Button";
import FormField from "../components/common/FormField";
import { useAuth } from "../context/AuthContext";
import { getCurrentUser, updateProfile } from "../services/authService";

const defaultProfile = {
  name: "",
  phone: "",
  location: "",
  preferredLanguage: "English",
  landSize: "",
  soilType: "",
  waterAvailability: "",
  currentCrop: ""
};

const PROFILE_FIELD_LIMITS = {
  name: 100,
  phone: 32,
  location: 200,
  landSize: 50,
  soilType: 100,
  waterAvailability: 100,
  currentCrop: 100
};

function ProfilePage() {
  const { user } = useAuth();
  const token = localStorage.getItem("farmtech-token");
  const [profile, setProfile] = useState(defaultProfile);
  const [displayName, setDisplayName] = useState(user?.name || "");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await getCurrentUser(token);
        const currentUser = response.user || {};
        setDisplayName(currentUser.name || "");
        setProfile({
          name: currentUser.name || "",
          phone: currentUser.phone || "",
          location: currentUser.location || "",
          preferredLanguage: currentUser.preferredLanguage || "English",
          landSize: currentUser.landSize || "",
          soilType: currentUser.soilType || "",
          waterAvailability: currentUser.waterAvailability || "",
          currentCrop: currentUser.currentCrop || ""
        });
      } catch (loadError) {
        setError(loadError.message || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [token]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setProfile((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!profile.name || profile.name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    for (const [field, limit] of Object.entries(PROFILE_FIELD_LIMITS)) {
      if (Array.from(profile[field] || "").length > limit) {
        const label = field === "landSize"
          ? "Land size"
          : field === "soilType"
            ? "Soil type"
            : field === "waterAvailability"
              ? "Water availability"
              : field === "currentCrop"
                ? "Current crop"
                : field[0].toUpperCase() + field.slice(1);
        setError(`${label} must be no more than ${limit} characters.`);
        return;
      }
    }

    setSaving(true);

    try {
      const response = await updateProfile(token, profile);
      setDisplayName(response.user?.name || profile.name.trim());
      setSuccess(response.message || "Profile updated successfully.");
    } catch (submitError) {
      setError(submitError.message || "Profile update failed.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading-box">Loading your profile...</div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-welcome">
        <span className="profile-initial" aria-hidden="true">
          {Array.from(displayName.trim())[0]?.toUpperCase() || "F"}
        </span>
        <div>
          <p>{user?.role === "FARMER" ? "Farmer profile" : "My profile"}</p>
          <h1>Welcome{displayName.trim() ? `, ${displayName.trim().split(/\s+/)[0]}` : " back"}!</h1>
          <span>Keep your contact details and language preference up to date.</span>
        </div>
      </div>

      <form className="form-panel" onSubmit={handleSubmit} noValidate>
        <h2>Personal details</h2>
        <div className="auth-grid">
          <FormField id="profile-name" label="Name" name="name" maxLength={100} value={profile.name} onChange={handleChange} />
          <FormField id="profile-phone" label="Phone" type="tel" name="phone" maxLength={32} value={profile.phone} onChange={handleChange} />
        </div>

        <div className="auth-grid">
          <FormField id="profile-location" label="Your Location" name="location" maxLength={200} value={profile.location} onChange={handleChange} />
          <FormField
            id="profile-language"
            label="Preferred language"
            name="preferredLanguage"
            value={profile.preferredLanguage}
            onChange={handleChange}
            options={[
              { value: "English", label: "English" },
              { value: "Hindi", label: "Hindi" },
              { value: "Marathi", label: "Marathi" }
            ]}
          />
        </div>

        <h2>Farm details</h2>
        <div className="auth-grid">
          <FormField id="profile-land-size" label="Land size" name="landSize" maxLength={50} value={profile.landSize} onChange={handleChange} />
          <FormField id="profile-soil-type" label="Soil type" name="soilType" maxLength={100} value={profile.soilType} onChange={handleChange} />
        </div>

        <div className="auth-grid">
          <FormField id="profile-water" label="Water availability" name="waterAvailability" maxLength={100} value={profile.waterAvailability} onChange={handleChange} />
          <FormField id="profile-crop" label="Current crop" name="currentCrop" maxLength={100} value={profile.currentCrop} onChange={handleChange} />
        </div>

        {error && <div className="error-box" role="alert">{error}</div>}
        {success && <div className="status-box" role="status"><span className="status-dot" aria-hidden="true" /> <span>{success}</span></div>}

        <Button type="submit" disabled={saving}>
          {saving ? "Saving profile..." : "Save profile"}
        </Button>
      </form>
    </div>
  );
}

export default ProfilePage;
