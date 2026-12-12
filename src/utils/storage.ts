export function getCitizenLevel(lifetimePoints: number): {
  title: string;
  nextTitle: string | null;
  min: number;
  max: number;
  progressPercent: number;
} {
  if (lifetimePoints >= 700) {
    return {
      title: 'Héroe Urbano',
      nextTitle: null,
      min: 700,
      max: 1000,
      progressPercent: 100,
    };
  }
  if (lifetimePoints >= 300) {
    return {
      title: 'Embajador Villanováno',
      nextTitle: 'Héroe Urbano',
      min: 300,
      max: 700,
      progressPercent: Math.min(100, Math.round(((lifetimePoints - 300) / 400) * 100)),
    };
  }
  return {
    title: 'Vecino Activo',
    nextTitle: 'Embajador Villanováno',
    min: 0,
    max: 300,
    progressPercent: Math.min(100, Math.round((lifetimePoints / 300) * 100)),
  };
}
