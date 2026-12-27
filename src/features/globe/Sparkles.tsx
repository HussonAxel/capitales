export function Sparkles() {
  return (
    <svg className="sparkles" viewBox="0 0 400 400" fill="currentColor">
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i} transform={`rotate(${i * 22.5 + 6} 200 200)`}>
          <g className="spark" style={{ animationDelay: `${(i % 3) * 55}ms` }}>
            {i % 2 ? (
              <circle cx="200" cy="39" r="3" />
            ) : (
              <path d="M200 25 Q201 37 211 38 Q201 39 200 51 Q199 39 189 38 Q199 37 200 25Z" />
            )}
          </g>
        </g>
      ))}
    </svg>
  )
}
