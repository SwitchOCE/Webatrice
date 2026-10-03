import { useCallback, useState } from 'react';

import { useWebClient } from '@cockatrice/datatrice/react';
import { server } from '@cockatrice/datatrice';
import { useAppSelector } from '@app/store';

export interface UserDisplay {
  position: { x: number; y: number } | null;
  isABuddy: boolean;
  isIgnored: boolean;
  isOnline: boolean;
  gamesDialogOpen: boolean;
  handleClick: (event: React.MouseEvent) => void;
  handleClose: () => void;
  onAddBuddy: () => void;
  onRemoveBuddy: () => void;
  onAddIgnore: () => void;
  onRemoveIgnore: () => void;
  onShowGames: () => void;
  closeGamesDialog: () => void;
}

export function useUserDisplay(userName: string): UserDisplay {
  const buddyList = useAppSelector((state) => server.Selectors.getBuddyList(state));
  const ignoreList = useAppSelector((state) => server.Selectors.getIgnoreList(state));
  const isOnline = useAppSelector((state) => server.Selectors.getIsUserOnline(state, userName));
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [gamesDialogOpen, setGamesDialogOpen] = useState(false);
  const webClient = useWebClient();

  const handleClick = (event: React.MouseEvent) => {
    event.preventDefault();
    setPosition({ x: event.clientX + 2, y: event.clientY + 4 });
  };

  const handleClose = () => setPosition(null);

  const isABuddy = Boolean(buddyList[userName]);
  const isIgnored = Boolean(ignoreList[userName]);

  const onAddBuddy = () => {
    webClient.request.session.addToBuddyList(userName);
    handleClose();
  };
  const onRemoveBuddy = () => {
    webClient.request.session.removeFromBuddyList(userName);
    handleClose();
  };
  const onAddIgnore = () => {
    webClient.request.session.addToIgnoreList(userName);
    handleClose();
  };
  const onRemoveIgnore = () => {
    webClient.request.session.removeFromIgnoreList(userName);
    handleClose();
  };
  // Desktop "Show this user's games": the dialog outlives the menu that opened it.
  const onShowGames = () => {
    setGamesDialogOpen(true);
    handleClose();
  };
  const closeGamesDialog = useCallback(() => setGamesDialogOpen(false), []);

  return {
    position,
    isABuddy,
    isIgnored,
    isOnline,
    gamesDialogOpen,
    handleClick,
    handleClose,
    onAddBuddy,
    onRemoveBuddy,
    onAddIgnore,
    onRemoveIgnore,
    onShowGames,
    closeGamesDialog,
  };
}
