import React from 'react';
import { MapPin, Globe, Github, Linkedin, Copy, CheckCheck } from 'lucide-react';
import { ProfileData, truncateAddress } from '@/lib/constants';

interface ProfileHeaderProps {
  profile: ProfileData;
  credentialCount: number;
}

const ProfileHeader: React.FC<ProfileHeaderProps> = ({ profile, credentialCount }) => {
  const [copied, setCopied] = React.useState(false);

  const copyAddress = () => {
    navigator.clipboard.writeText(profile.walletAddress);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="sol-card p-6 md:p-8">
      <div className="flex flex-col sm:flex-row items-start gap-5">
        {/* Avatar */}
        <div className="relative flex-shrink-0">
          {profile.imageUrl ? (
            <img
              src={profile.imageUrl}
              alt={profile.fullName}
              className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl object-cover border-2 border-border"
            />
          ) : (
            <div className="h-20 w-20 sm:h-24 sm:w-24 rounded-xl bg-gradient-primary flex items-center justify-center text-2xl font-bold text-primary-foreground">
              {profile.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
          )}
          <div className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full bg-sol-green border-2 border-background" title="On-chain verified" />
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0 w-full">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">{profile.fullName}</h1>
              <p className="text-sm text-sol-purple-glow font-medium mt-0.5">{profile.title}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="sol-badge-green">
                {credentialCount} Credential{credentialCount !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          {profile.bio && (
            <p className="text-sm text-muted-foreground mt-3 leading-relaxed max-w-2xl">{profile.bio}</p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-4 text-xs text-muted-foreground">
            {profile.location && (
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {profile.location}
              </span>
            )}
            {profile.website && (
              <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-sol-blue-glow transition-colors">
                <Globe className="h-3.5 w-3.5" />
                Website
              </a>
            )}
            {profile.github && (
              <a href={`https://github.com/${profile.github}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-foreground transition-colors">
                <Github className="h-3.5 w-3.5" />
                {profile.github}
              </a>
            )}
            {profile.linkedin && (
              <a href={`https://linkedin.com/in/${profile.linkedin}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-sol-blue-glow transition-colors">
                <Linkedin className="h-3.5 w-3.5" />
                LinkedIn
              </a>
            )}
          </div>

          {/* Wallet */}
          <div className="mt-4 flex items-center gap-2">
            <span className="font-mono text-xs text-muted-foreground bg-secondary px-2.5 py-1.5 rounded-md">
              {truncateAddress(profile.walletAddress, 8)}
            </span>
            <button
              onClick={copyAddress}
              className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
              title="Copy wallet address"
            >
              {copied ? <CheckCheck className="h-3.5 w-3.5 text-sol-green" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileHeader;
