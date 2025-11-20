"use client";

import React from "react";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { analytics } from "@/lib/analytics";

interface TabHeaderProps {
  value: string;
  onValueChange: (value: string) => void;
  tabs: { id: string; name: string; icon?: React.ReactNode }[];
  className?: string;
}

export function TabHeader({ value, onValueChange, tabs, className = "" }: TabHeaderProps) {
  const handleValueChange = (newValue: string) => {
    // タブ切替イベントを追跡
    const tab = tabs.find(t => t.id === newValue);
    if (tab) {
      analytics.trackTabSwitch(tab.name || tab.id);
    }
    onValueChange(newValue);
  };

  return (
    <div className={`w-full overflow-x-hidden ${className}`}>
      <Tabs value={value} onValueChange={handleValueChange} className="w-full">
        <TabsList className="flex w-full border-b border-border bg-transparent rounded-none p-0 overflow-x-hidden max-w-full overflow-y-hidden">
          {tabs.slice(0, 3).map((tab) => (
            <TabsTrigger 
              key={tab.id} 
              value={tab.id} 
              className="flex-1 min-w-0 overflow-hidden text-sm font-medium px-0 py-2 rounded-none !bg-transparent border-b-[6px] border-transparent data-[state=active]:border-secondary data-[state=active]:text-secondary truncate relative"
              style={{
                borderBottomWidth: '6px',
                borderBottomStyle: 'solid',
                borderBottomColor: 'transparent'
              }}
              data-state={value === tab.id ? 'active' : 'inactive'}
            >
              <div 
                className="absolute bottom-0 left-1/2 transform -translate-x-1/2 h-[2px] bg-secondary transition-all duration-200"
                style={{
                  width: value === tab.id ? '50%' : '0%'
                }}
              ></div>
              {tab.icon ? (
                <div className="flex items-center gap-1.5 justify-center">
                  {tab.icon}
                  {tab.name}
                </div>
              ) : (
                tab.name
              )}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  );
}
