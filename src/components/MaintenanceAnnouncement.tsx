'use client';

import { useEffect, useState } from 'react';
import { AlertTriangle, Clock, Wrench } from 'lucide-react';
import { format } from 'date-fns';
import { ja } from 'date-fns/locale';


interface MaintenanceInfo {
  id: string;
  isAnnouncement: boolean;
  isMaintenance: boolean;
  status: string; // "emergency", "scheduled", "active"
  startAt: string | null;
  endAt: string | null;
  message: string | null;
  createdAt: string;
  updatedAt: string;
}

export function MaintenanceAnnouncement() {
  const [maintenanceInfo, setMaintenanceInfo] = useState<MaintenanceInfo | null>(null);

  useEffect(() => {
    const fetchMaintenanceInfo = async () => {
      try {
        const response = await fetch('/api/maintenance');
        const data = await response.json();
        
        if (data.success && data.data) {
          setMaintenanceInfo(data.data);
        }
      } catch (error) {
        console.error('Failed to fetch maintenance info:', error);
      }
    };

    fetchMaintenanceInfo();
  }, []);

  // 告知表示の条件
  const shouldShowAnnouncement = maintenanceInfo?.isAnnouncement &&
    (maintenanceInfo.status === 'emergency' ||
     (maintenanceInfo.startAt && maintenanceInfo.endAt));


  if (!shouldShowAnnouncement) {
    return null;
  }

  // 日時フォーマット関数
  const formatDateTime = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return format(date, 'MM/dd HH:mm', { locale: ja });
    } catch (e) {
      console.error('Invalid date string:', dateString, e);
      return '無効な日付';
    }
  };

  return (
    <div className="bg-orange-50 border-b border-orange-200 px-4 py-2">
      <div className="flex flex-col items-center justify-center gap-1 text-sm">
        {/* 一行目: メンテナンス状態と時刻 */}
        <div className="flex items-center justify-center gap-2">
          {maintenanceInfo?.status === 'emergency' ? (
            <AlertTriangle className="h-4 w-4 text-red-500" />
          ) : (
            <Wrench className="h-4 w-4 text-orange-500" />
          )}
          <span className="font-medium text-orange-800">
            {maintenanceInfo?.status === 'emergency' ? '緊急メンテナンス中' :
             maintenanceInfo?.status === 'active' ? 'メンテナンス中' : 'メンテナンス予定'}
          </span>
          {maintenanceInfo?.status !== 'emergency' && maintenanceInfo?.startAt && maintenanceInfo?.endAt && (
            <>
              <span className="text-orange-600">|</span>
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                <span className="text-orange-600">
                  {maintenanceInfo?.status === 'active' 
                    ? `終了予定: ${formatDateTime(maintenanceInfo.endAt)}`
                    : `${formatDateTime(maintenanceInfo.startAt)} ～ ${formatDateTime(maintenanceInfo.endAt)}`
                  }
                </span>
              </div>
            </>
          )}
        </div>
        {/* 二行目: メッセージ */}
        {maintenanceInfo?.message && (
          <div className="text-orange-700 text-xs">
            {maintenanceInfo.message}
          </div>
        )}
      </div>
    </div>
  );
}
