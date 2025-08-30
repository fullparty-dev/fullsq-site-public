import React from 'react';

interface RoleIconProps {
  roleId: string;
  className?: string;
  size?: number;
}

export const RoleIcon: React.FC<RoleIconProps> = ({ roleId, className = '', size = 16 }) => {
  const getTankSvg = () => {
    return (
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        height={size} 
        viewBox="0 -960 960 960" 
        width={size} 
        fill="currentColor"
        className={className}
      >
        <path d="M480-80q-139-35-229.5-159.5T160-516v-244l320-120 320 120v244q0 152-90.5 276.5T480-80Z"/>
      </svg>
    );
  };

  const getDamageSvg = () => {
    return (
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        height={size} 
        viewBox="0 -960 960 960" 
        width={size} 
        fill="currentColor"
        className={className}
        style={{ transform: 'rotate(-90deg)' }}
      >
        <path d="M80-160v-160h160v160H80Zm240 0v-160h560v160H320ZM80-400v-160h160v160H80Zm240 0v-160h560v160H320ZM80-640v-160h160v160H80Zm240 0v-160h560v160H320Z"/>
      </svg>
    );
  };

  const getSupportSvg = () => {
    return (
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        height={size} 
        viewBox="0 -960 960 960" 
        width={size} 
        fill="currentColor"
        className={className}
      >
        <path d="M320-120v-200H120v-320h200v-200h320v200h200v320H640v200H320Z"/>
      </svg>
    );
  };

  // ロールに応じてSVGを返す
  switch (roleId) {
    case 'tank':
      return getTankSvg();
    case 'damage':
      return getDamageSvg();
    case 'support':
      return getSupportSvg();
    default:
      return null;
  }
};

export const ValorantRoleIcon: React.FC<RoleIconProps> = ({ roleId, className = '', size = 16 }) => {
  const getDuelistSvg = () => {
    return (
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        height={size} 
        viewBox="0 -960 960 960" 
        width={size} 
        fill="currentColor"
        className={className}
      >
        <path d="m336-280 144-144 144 144 56-56-144-144 144-144-56-56-144 144-144-144-56 56 144 144-144 144 56 56ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/>
      </svg>
    );
  };

  const getControllerSvg = () => {
    return (
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        height={size} 
        viewBox="0 -960 960 960" 
        width={size} 
        fill="currentColor"
        className={className}
      >
        <path d="m357-384 123-123 123 123 57-56-180-180-180 180 57 56ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/>
      </svg>
    );
  };

  const getInitiatorSvg = () => {
    return (
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        height={size} 
        viewBox="0 -960 960 960" 
        width={size} 
        fill="currentColor"
        className={className}
        style={{ transform: 'scaleX(-1)' }}
      >
        <path d="m452-160 200-390H512v-250L312-410h140v250Zm28 80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-400Zm0 320q133 0 226.5-93.5T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 133 93.5 226.5T480-160Z"/>
      </svg>
    );
  };

  const getPlayCircleSvg = () => {
    return (
      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        height={size} 
        viewBox="0 -960 960 960" 
        width={size} 
        fill="currentColor"
        className={className}
        style={{ transform: 'rotate(90deg)' }}
      >
        <path d="m380-300 280-180-280-180v360ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/>
      </svg>
    );
  };

  // ロールに応じてSVGを返す
  switch (roleId) {
    case 'duelist':
      return getDuelistSvg();
    case 'initiator':
      return getInitiatorSvg();
    case 'sentinel':
      return getPlayCircleSvg();
    case 'controller':
      return getControllerSvg();
    default:
      return null;
  }
};
