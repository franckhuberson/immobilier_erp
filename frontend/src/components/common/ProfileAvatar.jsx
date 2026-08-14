export default function ProfileAvatar({ user, large = false, assetUrl }) {
  const className = `avatar ${user.avatarUrl ? 'avatar-image' : ''} ${large ? 'avatar-large' : ''}`;
  if (user.avatarUrl) {
    return <img className={className} src={assetUrl(user.avatarUrl)} alt={`Photo de ${user.firstName || 'profil'}`} />;
  }
  return <span className={className}>{(user.firstName || 'A').charAt(0)}</span>;
}
