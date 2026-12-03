import { useEffect } from 'react';
import { Download, ExternalLink, FileText, Github, X } from 'lucide-react';
import type { BlogPostItem, CertificateItem, ProjectItem } from '../types/portfolio';

interface ProjectModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function ProjectDetailModal({ project, onClose }: ProjectModalProps) {
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-4">
      <div className="glass-panel-solid w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close project details"
          className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 pr-12">
          <span>{project.category || 'Engineering'}</span>
          <span aria-hidden="true">·</span>
          <span>{project.status}</span>
          {project.createdDate && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{project.createdDate}</span>
            </>
          )}
        </div>

        <h3 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-slate-100 mt-2">
          {project.title}
        </h3>

        {project.thumbnailUrl && (
          <div className="mt-5 overflow-hidden rounded-xl border border-slate-200/70 dark:border-slate-700/60 bg-slate-100 dark:bg-slate-800">
            <img
              src={project.thumbnailUrl}
              alt={project.title}
              referrerPolicy="no-referrer"
              className="w-full h-64 sm:h-80 object-cover"
            />
          </div>
        )}

        <p className="mt-6 text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line">
          {project.description || project.summary}
        </p>

        {project.technologies.length > 0 && (
          <div className="mt-6 pt-5 border-t border-slate-200/70 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Technologies</p>
            <p className="text-sm text-slate-800 dark:text-slate-200">
              {project.technologies.join('  ·  ')}
            </p>
          </div>
        )}

        {project.screenshots.length > 0 && (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {project.screenshots.map((shot, idx) => (
              <img
                key={`${shot}-${idx}`}
                src={shot}
                alt={`${project.title} screenshot ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover rounded-xl border border-slate-200/70 dark:border-slate-700/60"
              />
            ))}
          </div>
        )}

        <div className="mt-7 flex flex-wrap gap-3">
          {project.githubUrl && (
            <a
              href={project.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Github className="w-4 h-4" />
              <span>Source Repository</span>
            </a>
          )}
          {project.demoUrl && (
            <a
              href={project.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: 'var(--accent-color)' }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Live Demo</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

interface BlogModalProps {
  post: BlogPostItem | null;
  onClose: () => void;
}

export function BlogDetailModal({ post, onClose }: BlogModalProps) {
  useEffect(() => {
    if (!post) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [post, onClose]);

  if (!post) return null;

  const blocks = post.content.split('\n\n').filter((b) => b.trim().length > 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-4">
      <article className="glass-panel-solid w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-10 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close article"
          className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 pr-12">
          <span>{post.category}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{post.publishedAt}</span>
          {post.readTime && (
            <>
              <span aria-hidden="true">·</span>
              <span>{post.readTime}</span>
            </>
          )}
        </div>

        <h2 className="font-display text-2xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 mt-2 leading-tight">
          {post.title}
        </h2>

        {post.coverImageUrl && (
          <img
            src={post.coverImageUrl}
            alt={post.title}
            referrerPolicy="no-referrer"
            className="mt-6 w-full h-64 sm:h-80 object-cover rounded-xl border border-slate-200/70 dark:border-slate-700/60"
          />
        )}

        <div className="mt-7 space-y-4 text-base leading-7 text-slate-700 dark:text-slate-300">
          {blocks.map((block, i) => {
            if (block.startsWith('## ')) {
              return (
                <h3 key={i} className="font-display text-xl font-bold text-slate-900 dark:text-slate-100 pt-3">
                  {block.replace(/^##\s+/, '')}
                </h3>
              );
            }
            return <p key={i}>{block}</p>;
          })}
        </div>
      </article>
    </div>
  );
}

interface CertificateModalProps {
  certificate: CertificateItem | null;
  onClose: () => void;
}

export function CertificateModal({ certificate, onClose }: CertificateModalProps) {
  useEffect(() => {
    if (!certificate) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [certificate, onClose]);

  if (!certificate) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-4">
      <div className="glass-panel-solid w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 relative">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close certificate preview"
          className="absolute top-5 right-5 w-10 h-10 rounded-full flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 pr-12">
          <span>{certificate.issuer}</span>
          {certificate.issueDate && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{certificate.issueDate}</span>
            </>
          )}
          {certificate.credentialId && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono">ID: {certificate.credentialId}</span>
            </>
          )}
        </div>

        <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100 mt-2">
          {certificate.name}
        </h3>

        {certificate.description && (
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{certificate.description}</p>
        )}

        {certificate.fileUrl && certificate.fileType === 'image' && (
          <img
            src={certificate.fileUrl}
            alt={certificate.name}
            referrerPolicy="no-referrer"
            className="mt-5 w-full max-h-[55vh] object-contain rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950"
          />
        )}

        {certificate.fileUrl && certificate.fileType === 'pdf' && (
          <iframe
            src={certificate.fileUrl}
            title={certificate.name}
            className="mt-5 w-full h-[55vh] rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
          />
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          {certificate.verificationUrl && (
            <a
              href={certificate.verificationUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{ backgroundColor: 'var(--accent-color)' }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-white hover:opacity-90"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Verify Credential</span>
            </a>
          )}
          {certificate.fileUrl && (
            <a
              href={certificate.fileUrl}
              download
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="w-4 h-4" />
              <span>Download File</span>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

interface CvPreviewModalProps {
  open: boolean;
  cvUrl: string | null;
  cvFileName: string | null;
  fullName: string;
  onClose: () => void;
}

export function CvPreviewModal({ open, cvUrl, cvFileName, fullName, onClose }: CvPreviewModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-md p-4">
      <div className="glass-panel-solid w-full max-w-4xl max-h-[92vh] flex flex-col p-6 relative">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
              Curriculum Vitae — {fullName}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {cvFileName || 'Official Resume Document'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {cvUrl && (
              <a
                href={cvUrl}
                download={cvFileName || 'Promit_Poronjoy_Surjo_CV.pdf'}
                style={{ backgroundColor: 'var(--accent-color)' }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white hover:opacity-90"
              >
                <Download className="w-4 h-4" />
                <span>Download PDF</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close resume preview"
              className="w-9 h-9 rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex-1 min-h-[60vh]">
          {cvUrl ? (
            <iframe
              src={cvUrl}
              title="Curriculum Vitae Preview"
              className="w-full h-[68vh] rounded-xl border border-slate-200 dark:border-slate-700 bg-white"
            />
          ) : (
            <div className="h-[50vh] flex flex-col items-center justify-center text-center p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
              <FileText className="w-10 h-10 text-sky-600 dark:text-sky-400 mb-3" />
              <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
                PDF Resume Not Uploaded Yet
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mt-1">
                Upload your CV PDF inside the Admin Studio under Resume & CV to enable instant preview and public PDF downloads.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
