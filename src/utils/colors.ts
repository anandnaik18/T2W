export const getSkillColor = (skill: string) => {
  const colors = [
    { bg: 'bg-blue-500/10', text: 'text-blue-600', border: 'border-blue-200' },
    { bg: 'bg-emerald-500/10', text: 'text-emerald-600', border: 'border-emerald-200' },
    { bg: 'bg-violet-500/10', text: 'text-violet-600', border: 'border-violet-200' },
    { bg: 'bg-amber-500/10', text: 'text-amber-600', border: 'border-amber-200' },
    { bg: 'bg-rose-500/10', text: 'text-rose-600', border: 'border-rose-200' },
    { bg: 'bg-cyan-500/10', text: 'text-cyan-600', border: 'border-cyan-200' },
    { bg: 'bg-indigo-500/10', text: 'text-indigo-600', border: 'border-indigo-200' },
    { bg: 'bg-fuchsia-500/10', text: 'text-fuchsia-600', border: 'border-fuchsia-200' },
    { bg: 'bg-orange-500/10', text: 'text-orange-600', border: 'border-orange-200' },
    { bg: 'bg-teal-500/10', text: 'text-teal-600', border: 'border-teal-200' },
  ];

  // Simple hash function to get a consistent index
  let hash = 0;
  for (let i = 0; i < skill.length; i++) {
    hash = skill.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const index = Math.abs(hash) % colors.length;
  return colors[index];
};
