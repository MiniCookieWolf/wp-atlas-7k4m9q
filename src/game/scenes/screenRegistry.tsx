// Which component renders each screen (C1.1). Screens and HUD are Gemini's (src/ui); see PLAN.md §6.4.
import type { ComponentType } from 'react';
import type { Screen } from '../../state';
import {
  CreditsScreen,
  IntroScreen,
  LevelSelectScreen,
  MainMenu,
  ScenarioSelectScreen,
  SettingsScreen,
} from '../../ui/menus';
import { Hud } from '../../ui/hud';
import { GalleryScreen } from '../../ui/gallery/GalleryScreen';

export const SCREENS: Record<Exclude<Screen, 'exploration'>, ComponentType> = {
  menu: MainMenu,
  settings: SettingsScreen,
  credits: CreditsScreen,
  gallery: GalleryScreen,
  intro: IntroScreen,
  levelSelect: LevelSelectScreen,
  scenarioSelect: ScenarioSelectScreen,
};

/** DOM overlay drawn on top of the 3D canvas during exploration. */
export const ExplorationHud: ComponentType = Hud;
