"use client";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { uploadToR2 } from "@/app/actions/upload";

export default function Home() {
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [memories, setMemories] = useState<any[]>([]);

  // データ取得関数はそのまま
  const fetchMemories = async () => {
    const { data } = await supabase.from("memories").select("*").order("created_at", { ascending: false });
    if (data) setMemories(data);
  };

  useEffect(() => { fetchMemories(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content) return alert("文章を入力してください");

    let imageUrl = "";
    if (file) {
      const formData = new FormData();
      formData.append("file", file);
      // R2へアップロードしてファイル名を取得
      const fileName = await uploadToR2(formData);
      // 公開URLを組み立てる (例: https://pub-xxx.r2.dev/ファイル名)
      imageUrl = `${process.env.NEXT_PUBLIC_R2_PUBLIC_URL}/${fileName}`;
    }

    // Supabaseに文章と写真のURLを保存
    const { error } = await supabase
      .from("memories")
      .insert([{ content: content, image_url: imageUrl, user_name: "Daisuke" }]);

    if (!error) {
      setContent("");
      setFile(null);
      fetchMemories();
      alert("思い出を保存しました！");
    }
  };

  return (
    <main className="p-8 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold mb-8 text-blue-600">思い出共有日記</h1>

      <form onSubmit={handleSubmit} className="mb-12 p-6 bg-white shadow rounded-lg border">
        
        {/* 1. 写真を選ぶ (一番上) */}
        <div className="mb-6">
          <label className="block mb-2 text-sm font-bold text-gray-700">① 写真を選ぶ（1MBまで）</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const selected = e.target.files?.[0];
              if (selected && selected.size > 1024 * 1024) {
                alert("写真は1MB以下にしてください");
                e.target.value = "";
              } else if (selected) {
                setFile(selected);
              }
            }}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>

        {/* 2. 文章を書く */}
        <div className="mb-6">
          <label className="block mb-2 text-sm font-bold text-gray-700">② 思い出を文章にする</label>
          <textarea
            className="w-full p-3 border rounded text-black h-32"
            placeholder="どんな出来事だった？"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
        </div>

        {/* 3. ボタンを押す */}
        <button className="bg-blue-500 text-white px-6 py-3 rounded hover:bg-blue-600 font-bold w-full transition-colors">
          ③ この思い出を刻む
        </button>
      </form>

      {/* 一覧表示 */}
      <div className="space-y-6">
        {memories.map((m) => (
          <div key={m.id} className="p-4 border rounded bg-slate-50">
            {/* 写真があれば表示 */}
            {m.image_url && (
              <img src={m.image_url} alt="思い出" className="w-full h-48 object-cover rounded mb-4" />
            )}
            <p className="text-gray-800 whitespace-pre-wrap">{m.content}</p>
            <div className="text-xs text-gray-400 mt-4">{new Date(m.created_at).toLocaleString()}</div>
          </div>
        ))}
      </div>
    </main>
  );
}