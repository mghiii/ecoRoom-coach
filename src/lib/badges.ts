export interface BadgeDef {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  category: 'actions' | 'savings' | 'social' | 'special';
  check: (stats: BadgeStats) => boolean;
}

export interface BadgeStats {
  completedActions: number;
  euros: number;
  kwh: number;
  water: number;
  categories: string[];
  hasColoc: boolean;
  isColocLeader: boolean;
  consecutiveDays: number;
  monthlyActions: number;
  totalConsumptionEntries: number;
  hasAvatar: boolean;
  hasHousingProfile: boolean;
}

export const ALL_BADGES: BadgeDef[] = [
  // Actions milestones
  { id: 'first_action', name: 'Premier Pas', emoji: '🌱', desc: '1ère action complétée', category: 'actions', check: s => s.completedActions >= 1 },
  { id: 'five_actions', name: 'Éco-Engagé', emoji: '💚', desc: '5 actions complétées', category: 'actions', check: s => s.completedActions >= 5 },
  { id: 'ten_actions', name: 'Éco-Warrior', emoji: '💪', desc: '10 actions complétées', category: 'actions', check: s => s.completedActions >= 10 },
  { id: 'twenty_actions', name: 'Champion Vert', emoji: '🏆', desc: '20 actions complétées', category: 'actions', check: s => s.completedActions >= 20 },
  { id: 'fifty_actions', name: 'Légende Verte', emoji: '🌟', desc: '50 actions complétées', category: 'actions', check: s => s.completedActions >= 50 },
  { id: 'hundred_actions', name: 'Centurion Éco', emoji: '💯', desc: '100 actions complétées', category: 'actions', check: s => s.completedActions >= 100 },

  // Savings milestones
  { id: 'save_10', name: 'Petit Économe', emoji: '🪙', desc: '10€ économisés', category: 'savings', check: s => s.euros >= 10 },
  { id: 'save_50', name: 'Économe', emoji: '💰', desc: '50€ économisés', category: 'savings', check: s => s.euros >= 50 },
  { id: 'save_200', name: 'Super Économe', emoji: '💎', desc: '200€ économisés', category: 'savings', check: s => s.euros >= 200 },
  { id: 'save_500', name: 'Maître Épargne', emoji: '👑', desc: '500€ économisés', category: 'savings', check: s => s.euros >= 500 },
  { id: 'save_1000', name: 'Millionnaire Vert', emoji: '🤑', desc: '1000€ économisés', category: 'savings', check: s => s.euros >= 1000 },
  { id: 'energy_50', name: 'Économie d\'Énergie', emoji: '🔋', desc: '50 kWh économisés', category: 'savings', check: s => s.kwh >= 50 },
  { id: 'energy_100', name: 'Énergie Propre', emoji: '⚡', desc: '100 kWh économisés', category: 'savings', check: s => s.kwh >= 100 },
  { id: 'energy_500', name: 'Maître de l\'Énergie', emoji: '🌞', desc: '500 kWh économisés', category: 'savings', check: s => s.kwh >= 500 },
  { id: 'water_500', name: 'Ami de l\'Eau', emoji: '🚿', desc: '500L d\'eau économisés', category: 'savings', check: s => s.water >= 500 },
  { id: 'water_1000', name: 'Gardien de l\'Eau', emoji: '💧', desc: '1000L d\'eau économisés', category: 'savings', check: s => s.water >= 1000 },
  { id: 'water_5000', name: 'Protecteur des Océans', emoji: '🌊', desc: '5000L d\'eau économisés', category: 'savings', check: s => s.water >= 5000 },

  // Social & Colocation
  { id: 'coloc_member', name: 'Colocataire', emoji: '🏠', desc: 'Rejoindre une colocation', category: 'social', check: s => s.hasColoc },
  { id: 'coloc_leader', name: 'Chef de Coloc', emoji: '🏡', desc: 'Créer un groupe de coloc', category: 'social', check: s => s.isColocLeader },
  { id: 'all_categories', name: 'Polyvalent', emoji: '🌈', desc: 'Actions dans 4+ catégories', category: 'special', check: s => s.categories.length >= 4 },
  { id: 'two_categories', name: 'Explorateur', emoji: '🧭', desc: 'Actions dans 2+ catégories', category: 'special', check: s => s.categories.length >= 2 },

  // Profile & Engagement
  { id: 'profile_pic', name: 'Identité Verte', emoji: '📸', desc: 'Ajouter une photo de profil', category: 'special', check: s => s.hasAvatar },
  { id: 'housing_complete', name: 'Maison Connectée', emoji: '🔌', desc: 'Compléter le profil logement', category: 'special', check: s => s.hasHousingProfile },
  { id: 'tracker', name: 'Pisteur', emoji: '📊', desc: 'Saisir 3+ relevés conso', category: 'special', check: s => s.totalConsumptionEntries >= 3 },
  { id: 'tracker_10', name: 'Analyste', emoji: '📈', desc: 'Saisir 10+ relevés conso', category: 'special', check: s => s.totalConsumptionEntries >= 10 },

  // Special combos
  { id: 'monthly_5', name: 'Actif du Mois', emoji: '🔥', desc: '5 actions en un mois', category: 'special', check: s => s.monthlyActions >= 5 },
  { id: 'monthly_10', name: 'Star du Mois', emoji: '⭐', desc: '10 actions en un mois', category: 'special', check: s => s.monthlyActions >= 10 },
  { id: 'monthly_20', name: 'Héros du Mois', emoji: '🦸', desc: '20 actions en un mois', category: 'special', check: s => s.monthlyActions >= 20 },
  { id: 'eco_master', name: 'Éco-Maître', emoji: '🧙', desc: '30 actions + 200€ économisés', category: 'special', check: s => s.completedActions >= 30 && s.euros >= 200 },
  { id: 'eco_guru', name: 'Éco-Gourou', emoji: '🔮', desc: '50 actions + coloc + 4 catégories', category: 'special', check: s => s.completedActions >= 50 && s.hasColoc && s.categories.length >= 4 },
  { id: 'triple_saver', name: 'Triple Économie', emoji: '🎯', desc: 'Économiser en €, kWh et eau', category: 'special', check: s => s.euros > 0 && s.kwh > 0 && s.water > 0 },
];

export function getUnlockedBadges(stats: BadgeStats): BadgeDef[] {
  return ALL_BADGES.filter(b => b.check(stats));
}

export function getLevelFromActions(count: number): { name: string; emoji: string; next: number; stars: number } {
  if (count >= 100) return { name: 'Légende Ultime', emoji: '🏅', next: 200, stars: 6 };
  if (count >= 50) return { name: 'Légende Verte', emoji: '🌟', next: 100, stars: 5 };
  if (count >= 20) return { name: 'Champion Vert', emoji: '🏆', next: 50, stars: 4 };
  if (count >= 10) return { name: 'Éco-Warrior', emoji: '💪', next: 20, stars: 3 };
  if (count >= 5) return { name: 'Éco-Engagé', emoji: '💚', next: 10, stars: 2 };
  if (count >= 1) return { name: 'Débutant Éco', emoji: '🌱', next: 5, stars: 1 };
  return { name: 'Nouveau', emoji: '🌿', next: 1, stars: 0 };
}
