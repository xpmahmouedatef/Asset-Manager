import React from "react";
import { Link } from "wouter";
import { useGetDashboardSummary, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { AlertCircle, Camera, Activity, Scissors, Key } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">لوحة القيادة</h1>
        <Link href="/analyze">
          <Button className="gap-2">
            <Camera size={18} />
            تحليل جديد
          </Button>
        </Link>
      </div>

      {summary && !summary.has_api_key && (
        <Alert variant="destructive" className="border-destructive/50 bg-destructive/10 text-destructive-foreground">
          <AlertCircle className="h-5 w-5" />
          <AlertTitle className="text-lg">مفتاح API مفقود</AlertTitle>
          <AlertDescription className="mt-2 flex items-center justify-between">
            <span>تحتاج إلى إعداد مفتاح Gemini API الخاص بك لتتمكن من استخدام ميزة تحليل الوجه.</span>
            <Link href="/settings">
              <Button size="sm" variant="outline" className="border-destructive/50 hover:bg-destructive/20">
                الذهاب للإعدادات
              </Button>
            </Link>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card/50 border-border/50 backdrop-blur-sm hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">إجمالي التحليلات</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary?.total_analyses || 0}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {summary?.analyses_this_month || 0} تحليل هذا الشهر
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50 backdrop-blur-sm hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">استهلاك API</CardTitle>
            <Key className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{summary?.api_usage_percentage || 0}%</div>
            <Progress value={summary?.api_usage_percentage || 0} className="mt-3" />
          </CardContent>
        </Card>

        <Card className="bg-card/50 border-border/50 backdrop-blur-sm hover:border-primary/50 transition-colors">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">التسريحة المفضلة</CardTitle>
            <Scissors className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-xl font-bold truncate">
              {summary?.top_recommended_style || "لا توجد بيانات"}
            </div>
            <p className="text-xs text-muted-foreground mt-1">بناءً على تحليلاتك السابقة</p>
          </CardContent>
        </Card>
      </div>

      {summary?.latest_analysis && (
        <div className="space-y-4">
          <h2 className="text-xl font-bold">آخر تحليل</h2>
          <Card className="overflow-hidden border-border/50 bg-card/30">
            <div className="flex flex-col md:flex-row">
              <div className="w-full md:w-1/3 aspect-square relative bg-muted/20">
                <img 
                  src={summary.latest_analysis.original_image_url} 
                  alt="Face Analysis" 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex flex-col justify-center w-full md:w-2/3">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">شكل الوجه</p>
                    <p className="font-semibold text-lg">{summary.latest_analysis.face_shape}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">نوع الشعر</p>
                    <p className="font-semibold text-lg">{summary.latest_analysis.hair_type}</p>
                  </div>
                  <div className="col-span-2 mt-4">
                    <Link href={`/history`}>
                      <Button variant="outline" className="w-full sm:w-auto">عرض التفاصيل الكاملة</Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
