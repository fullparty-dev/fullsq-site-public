"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";

export default function EditProfileForm() {
  const [isEditing, setIsEditing] = useState(false);

  const [name, setName] = useState("");
  const [bio, setBio] = useState("");

  const [device, setDevice] = useState<string>("");

  const [ingameIds, setIngameIds] = useState<Record<string, string>>({
    "Apex Legends": "",
    "VALORANT": "",
    "Overwatch": "",
    "Rainbow Six Siege": "",
  });

  const [vcIds, setVcIds] = useState<Record<string, string>>({
    "Discord": "",
    "PS Party": "",
  });

  return (
    <form className="space-y-8">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={() => setIsEditing(!isEditing)}>
          {isEditing ? "完了" : "編集"}
        </Button>
      </div>

      {/* アバター画像アップロード */}
      <Card>
        <CardContent>
          <Label htmlFor="avatar">アバター画像</Label>
          {isEditing ? (
            <Input id="avatar" type="file" accept="image/*" />
          ) : (
            <p className="text-muted-foreground text-sm">（画像選択済み）</p>
          )}
        </CardContent>
      </Card>

      {/* バナー画像アップロード */}
      <Card>
        <CardContent>
          <Label htmlFor="banner">バナー画像</Label>
          {isEditing ? (
            <Input id="banner" type="file" accept="image/*" />
          ) : (
            <p className="text-muted-foreground text-sm">（画像選択済み）</p>
          )}
        </CardContent>
      </Card>

      {/* クリップ動画アップロード */}
      <Card>
        <CardContent>
          <Label htmlFor="clip">マイクリップ動画</Label>
          {isEditing ? (
            <Input id="clip" type="file" accept="video/*" />
          ) : (
            <p className="text-muted-foreground text-sm">（動画選択済み）</p>
          )}
        </CardContent>
      </Card>

      {/* ユーザー名 */}
      <Card>
        <CardContent>
          <Label htmlFor="name">ユーザー名</Label>
          {isEditing ? (
            <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="ユーザー名を入力" />
          ) : (
            <p>{name || "未設定"}</p>
          )}
        </CardContent>
      </Card>

      {/* ひとこと */}
      <Card>
        <CardContent>
          <Label htmlFor="bio">ひとこと</Label>
          {isEditing ? (
            <Textarea id="bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="ひとことを入力" />
          ) : (
            <p>{bio || "未設定"}</p>
          )}
        </CardContent>
      </Card>

      {/* 所有デバイス選択 */}
      <section className="space-y-4 border p-4 rounded-md shadow-sm">
        <div>
          <p className="text-sm font-semibold">デバイス</p>
          <p className="text-xs text-muted-foreground">使用しているデバイスを1つ選択してください</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {["PC", "PS5", "Xbox", "Switch"].map((d) => (
            <label key={d} className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name="device"
                checked={device === d}
                onChange={() => setDevice(d)}
              />
              {d}
            </label>
          ))}
        </div>
      </section>

      {/* ゲーム内ID一覧 */}
      <Card>
        <CardContent>
          <div>
            <p className="text-sm font-semibold">ゲーム内ID</p>
            <p className="text-xs text-muted-foreground">各ゲームごとのIDを入力してください</p>
          </div>
          <div className="space-y-3">
            {Object.entries(ingameIds).map(([title, value]) => (
              <div key={title} className="space-y-1">
                <Label htmlFor={`ingame-${title}`}>{title}</Label>
                {isEditing ? (
                  <Input
                    id={`ingame-${title}`}
                    value={value}
                    onChange={(e) => setIngameIds({ ...ingameIds, [title]: e.target.value })}
                    placeholder={`${title} のIDを入力`}
                    autoComplete="off"
                  />
                ) : (
                  <p>{value || "未設定"}</p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* VCツールID一覧 */}
      <Card>
        <CardContent>
          <div>
            <p className="text-sm font-semibold">VCツールID</p>
            <p className="text-xs text-muted-foreground">ボイスチャットツールごとのIDを入力してください</p>
          </div>
          <div className="space-y-3">
            {Object.entries(vcIds).map(([tool, value]) => (
              <div key={tool} className="space-y-1">
                <Label htmlFor={`vc-${tool}`}>{tool}</Label>
                {isEditing ? (
                  <Input
                    id={`vc-${tool}`}
                    value={value}
                    onChange={(e) => setVcIds({ ...vcIds, [tool]: e.target.value })}
                    placeholder={`${tool} のIDを入力`}
                    autoComplete="off"
                  />
                ) : (
                  <p>{value || "未設定"}</p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {isEditing && (
        <div>
          <Button type="submit">保存する</Button>
        </div>
      )}
    </form>
  );
}