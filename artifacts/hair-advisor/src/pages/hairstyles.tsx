import React, { useState } from "react";
import { useListHairstyles, getListHairstylesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Star } from "lucide-react";

const faceShapeAr: Record<string, string> = {
  oval: "بيضاوي", round: "مستدير", square: "مربع",
  rectangle: "مستطيل", heart: "قلبي", diamond: "معيني", triangle: "مثلثي",
};

const categoryAr: Record<string, string> = {
  short: "قصير", medium: "متوسط", long: "طويل",
};

export default function Hairstyles() {
  const [faceShape, setFaceShape] = useState<string>("all");
  const [gender, setGender] = useState<string>("all");

  const queryParams = {
    ...(faceShape !== "all" && { face_shape: faceShape }),
    ...(gender !== "all" && { gender }),
  };

  const { data, isLoading } = useListHairstyles(queryParams, {
    query: { queryKey: getListHairstylesQueryKey(queryParams) }
  });

  const hairstyles = data?.hairstyles || [];

  return (
    <div className="space-y-8 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold mb-2">كتالوج التسريحات</h1>
        <p className="text-muted-foreground">
          تصفح {hairstyles.length > 0 ? hairstyles.length : ""} تسريحة متاحة مع التوصيات المخصصة
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 p-4 bg-card/50 border border-border/50 rounded-xl backdrop-blur-sm">
        <div className="flex-1 space-y-1.5">
          <label className="text-xs text-muted-foreground font-medium pr-1">شكل الوجه</label>
          <Select value={faceShape} onValueChange={setFaceShape} dir="rtl">
            <SelectTrigger>
              <SelectValue placeholder="اختر شكل الوجه" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">جميع الأشكال</SelectItem>
              <SelectItem value="oval">بيضاوي (Oval)</SelectItem>
              <SelectItem value="round">مستدير (Round)</SelectItem>
              <SelectItem value="square">مربع (Square)</SelectItem>
              <SelectItem value="heart">قلبي (Heart)</SelectItem>
              <SelectItem value="diamond">معيني (Diamond)</SelectItem>
              <SelectItem value="rectangle">مستطيل (Rectangle)</SelectItem>
              <SelectItem value="triangle">مثلثي (Triangle)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex-1 space-y-1.5">
          <label className="text-xs text-muted-foreground font-medium pr-1">الجنس</label>
          <Select value={gender} onValueChange={setGender} dir="rtl">
            <SelectTrigger>
              <SelectValue placeholder="اختر الجنس" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="male">رجال</SelectItem>
              <SelectItem value="female">نساء</SelectItem>
              <SelectItem value="unisex">للجنسين</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => (
            <Skeleton key={i} className="aspect-[3/4] w-full rounded-xl" />
          ))}
        </div>
      ) : hairstyles.length === 0 ? (
        <div className="text-center py-20 flex flex-col items-center justify-center opacity-60">
          <Search className="w-12 h-12 mb-4" />
          <h3 className="text-xl font-medium mb-2">لا توجد نتائج</h3>
          <p className="text-muted-foreground">جرب تغيير فلاتر البحث</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {hairstyles.map((style) => (
            <Card
              key={style.id}
              className="overflow-hidden border-border/40 hover:border-primary/50 transition-all hover:shadow-lg hover:shadow-primary/5 group bg-card/40"
            >
              <div className="aspect-[4/5] overflow-hidden relative">
                <img
                  src={style.image_url}
                  alt={style.name_ar ?? style.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=400";
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/95 via-background/20 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <Badge className="bg-primary/20 text-primary-foreground backdrop-blur-md border border-primary/30 mb-2 text-xs">
                    {categoryAr[style.category ?? ""] || style.category}
                  </Badge>
                  <h3 className="text-xl font-bold text-white mb-0.5">{style.name_ar}</h3>
                  <p className="text-xs text-white/60">{style.name}</p>
                </div>
                {style.popularity_score && style.popularity_score > 85 && (
                  <div className="absolute top-3 left-3 bg-primary/90 backdrop-blur-sm rounded-full px-2 py-1 flex items-center gap-1">
                    <Star className="w-3 h-3 text-primary-foreground fill-primary-foreground" />
                    <span className="text-[10px] text-primary-foreground font-bold">الأكثر طلباً</span>
                  </div>
                )}
              </div>
              <CardContent className="p-4">
                <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-3">
                  {style.description_ar}
                </p>

                <div className="border-t border-border/50 pt-3">
                  <div className="text-xs text-muted-foreground mb-2">يناسب أشكال الوجه:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(style.suitable_face_shapes || []).map(shape => (
                      <span key={shape} className="text-[10px] px-2 py-0.5 bg-primary/10 text-primary border border-primary/20 rounded-full">
                        {faceShapeAr[shape] || shape}
                      </span>
                    ))}
                  </div>
                </div>

                {style.popularity_score && (
                  <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Star className="w-3 h-3 text-primary fill-primary" />
                      <span>شعبية {style.popularity_score}%</span>
                    </div>
                    <span>{style.times_recommended?.toLocaleString("ar")} توصية</span>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
