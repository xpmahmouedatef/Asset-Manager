import React from "react";
import { useListAnalyses, getListAnalysesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Calendar, Sparkles } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Camera } from "lucide-react";

const faceShapeAr: Record<string, string> = {
  oval: "بيضاوي", round: "مستدير", square: "مربع",
  rectangle: "مستطيل", heart: "قلبي", diamond: "معيني", triangle: "مثلثي",
};
const hairTypeAr: Record<string, string> = {
  straight: "مستقيم", wavy: "متموج", curly: "مجعد", coily: "حلزوني",
};
const hairDensityAr: Record<string, string> = {
  thin: "خفيف", medium: "متوسط", thick: "كثيف",
};
const skinToneAr: Record<string, string> = {
  fair: "فاتح", medium: "متوسط", olive: "زيتوني", brown: "بني", dark: "داكن",
};

export default function History() {
  const { data, isLoading } = useListAnalyses({ limit: 20 }, {
    query: { queryKey: getListAnalysesQueryKey({ limit: 20 }) }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">السجل</h1>
        <div className="grid gap-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-36 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const analyses = data?.analyses || [];

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">سجل التحليلات</h1>
          <p className="text-muted-foreground text-sm mt-1">جميع تحليلاتك السابقة</p>
        </div>
        <div className="text-sm text-muted-foreground bg-muted/30 border border-border/50 px-3 py-1.5 rounded-full">
          {data?.total || 0} تحليل إجمالي
        </div>
      </div>

      {analyses.length === 0 ? (
        <Card className="border-dashed border-2 border-border/50 bg-card/20 p-16 text-center">
          <Sparkles className="w-12 h-12 text-primary/40 mx-auto mb-4" />
          <h3 className="text-xl font-bold mb-2">لا توجد تحليلات بعد</h3>
          <p className="text-muted-foreground mb-6">ابدأ بتحليل صورتك للحصول على توصيات مخصصة</p>
          <Link href="/analyze">
            <Button className="gap-2">
              <Camera size={18} />
              ابدأ التحليل
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4">
          {analyses.map((analysis) => (
            <Card
              key={analysis.id}
              className="overflow-hidden border-border/50 hover:border-primary/30 transition-colors bg-card/40 backdrop-blur-sm group"
            >
              <CardContent className="p-0 flex flex-col sm:flex-row">
                {analysis.original_image_url ? (
                  <div className="w-full sm:w-36 h-32 sm:h-auto relative bg-muted/20 flex-shrink-0">
                    <img
                      src={analysis.original_image_url}
                      alt="تحليل"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <div className="w-full sm:w-36 h-32 sm:h-auto bg-primary/5 flex items-center justify-center flex-shrink-0">
                    <Sparkles className="w-8 h-8 text-primary/30" />
                  </div>
                )}
                <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center text-xs text-muted-foreground mb-3">
                      <Calendar className="w-3 h-3 ml-1" />
                      {format(new Date(analysis.created_at ?? Date.now()), "dd MMMM yyyy - HH:mm", { locale: ar })}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge className="bg-primary/15 text-primary border-primary/25 text-xs">
                        شكل الوجه: {faceShapeAr[analysis.face_shape ?? ""] || analysis.face_shape}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        الشعر: {hairTypeAr[analysis.hair_type ?? ""] || analysis.hair_type}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        الكثافة: {hairDensityAr[analysis.hair_density ?? ""] || analysis.hair_density}
                      </Badge>
                      <Badge variant="outline" className="text-xs">
                        البشرة: {skinToneAr[analysis.skin_tone ?? ""] || analysis.skin_tone}
                      </Badge>
                      {analysis.confidence_score && (
                        <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs">
                          دقة: {Math.round((analysis.confidence_score as number) * 100)}%
                        </Badge>
                      )}
                    </div>
                  </div>

                  {analysis.analysis_ar && (
                    <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2">
                      {analysis.analysis_ar}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
