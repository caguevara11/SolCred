import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award, BookOpen, Wrench, Code, GraduationCap, FolderGit2,
  Trophy, Briefcase, Zap, FileCheck, ExternalLink, ShieldCheck, Calendar
} from 'lucide-react';
import { CredentialData, CREDENTIAL_TYPE_COLORS, formatDate, truncateAddress } from '@/lib/constants';

const iconMap: Record<string, React.FC<{ className?: string }>> = {
  'Certification': Award,
  'Course': BookOpen,
  'Workshop': Wrench,
  'Hackathon': Code,
  'Bootcamp': GraduationCap,
  'Degree': GraduationCap,
  'Project': FolderGit2,
  'Award': Trophy,
  'Professional Experience': Briefcase,
  'Skill': Zap,
};

interface CredentialCardProps {
  credential: CredentialData;
  showVerifyButton?: boolean;
  compact?: boolean;
}

const CredentialCard: React.FC<CredentialCardProps> = ({ credential, showVerifyButton = true, compact = false }) => {
  const colors = CREDENTIAL_TYPE_COLORS[credential.credentialType] || CREDENTIAL_TYPE_COLORS['Certification'];
  const IconComponent = iconMap[credential.credentialType] || FileCheck;

  const isExpired = credential.expirationDate && new Date(credential.expirationDate) < new Date();

  return (
    <div className="sol-card-credential p-5 flex flex-col gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className={`flex-shrink-0 flex h-10 w-10 items-center justify-center rounded-lg ${colors.bg} ${colors.border} border`}>
            <IconComponent className={`h-5 w-5 ${colors.text}`} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground truncate">{credential.name}</h3>
            <p className="text-xs text-muted-foreground mt-0.5">{credential.issuer}</p>
          </div>
        </div>
        <span className={`sol-badge ${colors.bg} ${colors.text} ${colors.border} border flex-shrink-0`}>
          {credential.credentialType}
        </span>
      </div>

      {!compact && (
        <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
          {credential.description}
        </p>
      )}

      <div className="flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {formatDate(credential.issueDate)}
        </span>
        {credential.expirationDate && (
          <span className={isExpired ? 'text-destructive' : ''}>
            {isExpired ? 'Expired' : `Exp: ${formatDate(credential.expirationDate)}`}
          </span>
        )}
      </div>

      {!compact && (
        <div className="pt-2 border-t border-border">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-muted-foreground truncate">
              ID: {credential.id}
            </span>
            <div className="flex items-center gap-2 flex-shrink-0">
              {credential.evidenceUrl && (
                <a
                  href={credential.evidenceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[10px] text-sol-blue-glow hover:underline"
                >
                  <ExternalLink className="h-3 w-3" />
                  Evidence
                </a>
              )}
              {showVerifyButton && (
                <Link
                  to={`/verify/${credential.id}`}
                  className="sol-btn-accent flex items-center gap-1 px-3 py-1.5 text-xs"
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verify
                </Link>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CredentialCard;
