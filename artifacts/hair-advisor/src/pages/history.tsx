import React from "react";
import { useListAnalyses, getListAnalysesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Calendar, ChevronLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";

export default function History() {
  const { data, isLoading } = useListAnalyses({ limit: 20 }, {
    query: { queryKey: getListAnalysesQueryKey({ limit: 20 }) }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">السجل السابقة</h1>
        <div className="grid gap-4">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-32 w-full rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const analyses = data?.analyses || [];

  return (
    <div className="space-y-8 animate-in fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">السجل</h1>
        <div className="text-sm text-muted-foreground bg-muted/30 px-3 py-1 rounded-full">
          {data?.total || 0} تحليل
        </div>
      </div>

      {analyses.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-border/50 rounded-xl bg-card/20">
          <p className="text-muted-foreground mb-4">لم تقم بأي تحليل بعد</p>
          <Link href="/analyze" className="text-primary hover:underline font-medium">
            ابدأ تحليلك الأول الآن
          </Link>
        </div>
      ) : (
        <div className="grid gap-4">
          {analyses.map((analysis) => (
            <Card key={analysis.id} className="overflow-hidden border-border/50 hover:border-primary/30 transition-colors bg-card/40 backdrop-blur-sm group">
              <CardContent className="p-0 flex flex-col sm:flex-row">
                <div className="w-full sm:w-32 aspect-square sm:aspect-auto sm:h-auto relative bg-muted/20">
                  <img 
                    src={analysis.original_image_url} 
                    alt="Analysis" 
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center text-xs text-muted-foreground mb-2">
                      <Calendar className="w-3 h-3 ml-1" />
                      {format(new Date(analysis.created_at), 'dd MMMM yyyy', { locale: ar })}
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3">
                      <span className="bg-primary/10 text-primary px-2.5 py-1 rounded text-xs font-medium border border-primary/20">
                        {analysis.face_shape}
                      </span>
                      <span className="bg-secondary/20 text-secondary-foreground px-2.5 py-1 rounded text-xs font-medium border border-secondary/30">
                        {analysis.hair_type}
                      </span>
                      <span className="bg-muted px-2.5 py-1 rounded text-xs font-medium">
                        {analysis.skin_tone}
                      </span>
                    </div>
                  </div>
                  
                  {/* Full details wouldn't fit here easily without dedicated page, but we can make it look interactive */}
                  <div className="mt-4 flex justify-end">
                    <div className="text-sm text-primary flex items-center group-hover:translate-x-1 transition-transform">
                      <span>عرض التفاصيل</span>
                      <ChevronLeft className="w-4 h-4 mr-1" />
                    </div>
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
