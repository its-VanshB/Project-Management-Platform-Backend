const PALETTE = [
  "#4f46e5",
  "#0891b2",
  "#059669",
  "#d97706",
  "#e11d48",
  "#7c3aed",
  "#2563eb",
];

function getInitials(user) {
  const name = user?.fullName || user?.username || user?.email || "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function getColor(seed = "") {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = seed.charCodeAt(i) + ((hash << 5) - hash);
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

export default function Avatar({ user, size = 32 }) {
  const avatarUrl = user?.avatar?.url;
  const hasRealAvatar =
    avatarUrl && !avatarUrl.includes("placehold.co") && avatarUrl.trim() !== "";

  if (hasRealAvatar) {
    return (
      <img
        src={avatarUrl}
        alt={user?.fullName || user?.username || "User"}
        className="avatar"
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    <span
      className="avatar"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(11, Math.round(size * 0.38)),
        backgroundColor: getColor(user?.username || user?.email || "user"),
      }}
      title={user?.fullName || user?.username || ""}
    >
      {getInitials(user)}
    </span>
  );
}
