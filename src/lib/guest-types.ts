import type { Attendance } from "./rsvp";

export interface PublicEvent {
  id: string;
  year: number;
  date: string;
  timezone: string;
  arrivalTime: string | null;
  endTime: string | null;
  address: string | null;
  parkingNotes: string | null;
  welcomeMessage: string | null;
  thankYouMessage: string | null;
  rsvpDeadline: string | null;
  playlistUrl: string | null;
  showTrivia: boolean;
  showPlaylist: boolean;
  showCountdown: boolean;
  triviaTime: string | null;
  triviaFormat: string | null;
  triviaCategories: string | null;
  triviaRules: string | null;
  logoUrl: string | null;
  trophyUrl: string | null;
}

export interface OwnHousehold {
  householdName: string;
  contactName: string;
  status: Attendance;
  adults: number;
  children: number;
  email: string;
  note: string;
  dishCount: number;
}

export type DishCategory = "appetizer" | "dessert";

export interface DishDTO {
  id: string;
  category: DishCategory;
  name: string;
  household: string;
  quantity: string | null;
  tags: string[];
  note: string | null;
  mine: boolean;
}

export interface SongDTO {
  id: string;
  song: string;
  artist: string | null;
  household: string;
  mine: boolean;
}

export interface ChampionDTO {
  year: number;
  name: string;
  photoUrl: string | null;
}

export type GuestState =
  | { unlocked: false; logoUrl: string | null }
  | {
      unlocked: true;
      event: PublicEvent;
      household: OwnHousehold | null;
      dishes: DishDTO[];
      songs: SongDTO[];
      champions: ChampionDTO[];
    };

export type SaveRsvpResult =
  | { status: "saved"; created: boolean; editToken: string | null }
  | { status: "confirm_release"; dishCount: number };

export type SaveDishResult =
  | { status: "saved" }
  | { status: "duplicate"; kind: "exact" | "similar"; household: string; dish: string }
  | { status: "not_attending" };

export type AddSongResult = { status: "saved" } | { status: "exists" };
