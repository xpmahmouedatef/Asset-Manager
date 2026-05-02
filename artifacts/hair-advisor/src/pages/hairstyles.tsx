import React, { useState } from "react";
import { useListHairstyles, getListHairstylesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search } from "lucide-react";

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

  return (
    <div className="space-y-8 animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold mb-2">كتالوج التسريحات</h1>
        <p className="text-muted-foreground">تصفح أحدث وأفضل التسريحات المتاحة</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4 p-4 bg-card/50 border border-border/50 rounded-xl backdrop-blur-sm">
        <div className="flex-1 space-y-1.5">
          <label className="text-xs text-muted-foreground font-medium pr-1">شكل الوجه</label>
          <Select value={faceShape} onValueChange={setFaceShape} dir="rtl">
            <SelectTrigger>
              <SelectValue placeholder="اختر شكل الوجه" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="oval">بيضاوي (Oval)</SelectItem>
              <SelectItem value="round">دائري (Round)</SelectItem>
              <SelectItem value="square">مربع (Square)</SelectItem>
              <SelectItem value="heart">قلب (Heart)</SelectItem>
              <SelectItem value="diamond">ماسي (Diamond)</SelectItem>
              <SelectItem value="oblong">مستطيل (Oblong)</SelectItem>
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
      ) : data?.hairstyles.length === 0 ? (
        <div className="text-center py-20 flex flex-col items-center justify-center opacity-50">
          <Search className="w-12 h-12 mb-4" />
          <h3 className="text-xl font-medium">لا توجد نتائج</h3>
          <p>جرب تغيير فلاتر البحث</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {data?.hairstyles.map((style) => (
            <Card key={style.id} className="overflow-hidden border-border/40 hover:border-primary/50 transition-all hover:shadow-lg hover:shadow-primary/5 group bg-card/40">
              <div className="aspect-[4/5] overflow-hidden relative">
                <img 
                  src={style.image_url} 
                  alt={style.name_ar} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent"></div>
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <span className="text-xs font-medium px-2 py-1 rounded bg-primary/20 text-primary-foreground backdrop-blur-md border border-primary/30 mb-2 inline-block">
                    {style.category}
                  </span>
                  <h3 className="text-xl font-bold text-white mb-1">{style.name_ar}</h3>
                </div>
              </div>
              <CardContent className="p-5">
                <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed mb-4">
                  {style.description_ar}
                </p>
                
                <div className="pt-4 border-t border-border/50">
                  <div className="text-xs text-muted-foreground mb-2">يناسب أشكال الوجه:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {style.suitable_face_shapes.map(shape => (
                      <span key={shape} className="text-[10px] px-2 py-0.5 bg-muted rounded-full">
                        {shape}
                      </span>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
