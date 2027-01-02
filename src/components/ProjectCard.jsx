import { Link } from 'react-router-dom'
import { useSiteSettings } from '../contexts/SiteSettingsContext'

export default function ProjectCard({ project, compact = false }) {
  const { settings } = useSiteSettings()

  const decorClass =
    settings.card_style === 'bordered' ? 'border border-gray-200 shadow-none hover:border-gray-400' :
    settings.card_style === 'minimal'  ? 'border border-transparent shadow-none' :
    'border border-gray-200 shadow-sm hover:shadow-md'

  return (
    <Link to={`/projects/${project.id}`} className={`block bg-white ${decorClass} rounded-xl overflow-hidden transition-shadow`}>
      {compact ? null : project.cover_url ? (
        <img src={project.cover_url} alt={project.title} loading="lazy" className="w-full h-40 object-cover" />
      ) : (
        <div className="w-full h-40 bg-gray-50 flex items-center justify-center text-gray-300 text-4xl">🗂</div>
      )}
      <div className="p-4">
        <h3 className="text-sm font-semibold mb-1">{project.title}</h3>
        <p className="text-xs text-gray-500 leading-relaxed mb-3 line-clamp-2">{project.description}</p>
        <div className="flex gap-1 flex-wrap">
          {(compact ? (project.tags ?? []).slice(0, 3) : (project.tags ?? [])).map(tag => (
            <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{tag}</span>
          ))}
        </div>
      </div>
    </Link>
  )
}
