import React, { useState, useRef } from "react";
import { useCreateAnalysis, useGetSettings, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Upload, Camera, Sparkles, AlertCircle, RefreshCw, CheckCircle2, Star } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import Webcam from "react-webcam";
import { Link } from "wouter";

const faceShapeAr: Record<string, string> = {
  oval: "بيضاوي",
  round: "مستدير",
  square: "مربع",
  rectangle: "مستطيل",
  heart: "قلبي",
  diamond: "معيني",
  triangle: "مثلثي",
};

const hairTypeAr: Record<string, string> = {
  straight: "مستقيم",
  wavy: "متموج",
  curly: "مجعد",
  coily: "حلزوني",
};

const hairDensityAr: Record<string, string> = {
  thin: "خفيف",
  medium: "متوسط",
  thick: "كثيف",
};

const skinToneAr: Record<string, string> = {
  fair: "فاتح",
  medium: "متوسط",
  olive: "زيتوني",
  brown: "بني",
  dark: "داكن",
};

const recTypeAr: Record<string, { label: string; color: string }> = {
  best_match: { label: "الأنسب", color: "bg-primary/20 text-primary" },
  good_match: { label: "مناسب", color: "bg-emerald-500/20 text-emerald-400" },
  alternative: { label: "بديل", color: "bg-muted text-muted-foreground" },
};

export default function Analyze() {
  const [image, setImage] = useState<string | null>(null);
  const [isCapturing, setIsCapturing] = useState(false);
  const webcamRef = useRef<Webcam>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const { data: settings } = useGetSettings({ query: { queryKey: getGetSettingsQueryKey() } });
  const analyzeMutation = useCreateAnalysis();

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({ title: "الملف كبير جداً", description: "يجب أن يكون حجم الصورة أقل من 10 ميغابايت", variant: "destructive" });
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const capturePhoto = React.useCallback(() => {
    if (webcamRef.current) {
      const imageSrc = webcamRef.current.getScreenshot();
      if (imageSrc) {
        setImage(imageSrc);
        setIsCapturing(false);
      }
    }
  }, [webcamRef]);

  const handleAnalyze = () => {
    if (!image) return;
    const base64 = image.split(",")[1] || image;
    analyzeMutation.mutate({ data: { image_base64: base64 } }, {
      onError: (error: any) => {
        const msg = error?.response?.data?.message || error.message || "حدث خطأ أثناء تحليل الصورة";
        toast({ title: "خطأ في التحليل", description: msg, variant: "destructive" });
      },
    });
  };

  if (settings && !settings.has_gemini_api_key) {
    return (
      <div className="max-w-2xl mx-auto mt-10">
        <Alert className="border-amber-500/50 bg-amber-500/10">
          <AlertCircle className="h-5 w-5 text-amber-500" />
          <AlertTitle className="text-lg text-amber-400">مفتاح API مطلوب</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col items-start gap-4">
            <p className="text-muted-foreground">لا يمكنك استخدام ميزة التحليل دون إعداد مفتاح Gemini API أولاً.</p>
            <Link href="/settings">
              <Button className="border-amber-500/50">الانتقال للإعدادات</Button>
            </Link>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  if (analyzeMutation.isPending) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6">
        <div className="relative">
          <div className="absolute inset-0 bg-primary/20 rounded-full blur-xl animate-pulse"></div>
          <Sparkles className="w-16 h-16 text-primary animate-bounce relative z-10" />
        </div>
        <h2 className="text-2xl font-bold animate-pulse">جاري تحليل ملامح الوجه...</h2>
        <p className="text-muted-foreground">يعمل الذكاء الاصطناعي على استخراج أفضل التسريحات المناسبة لك</p>
        <div className="flex gap-2 mt-4">
          {["تحليل الوجه", "تحديد نوع الشعر", "اقتراح التسريحات"].map((step, i) => (
            <div key={i} className="text-xs text-muted-foreground bg-card/50 border border-border/50 px-3 py-1 rounded-full animate-pulse" style={{ animationDelay: `${i * 0.3}s` }}>
              {step}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (analyzeMutation.isSuccess && analyzeMutation.data) {
    const { analysis, recommendations } = analyzeMutation.data;

    return (
      <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">نتيجة التحليل</h1>
            <p className="text-muted-foreground text-sm mt-1">تم تحليل صورتك بنجاح باستخدام الذكاء الاصطناعي</p>
          </div>
          <Button variant="outline" onClick={() => { setImage(null); analyzeMutation.reset(); }}>
            <RefreshCw className="ml-2 w-4 h-4" />
            تحليل جديد
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 space-y-6">
            {/* Show the uploaded image from state if no URL stored */}
            {(image || analysis.original_image_url) && (
              <Card className="overflow-hidden border-primary/20">
                <img
                  src={analysis.original_image_url || image || ""}
                  alt="صورتك"
                  className="w-full aspect-[3/4] object-cover"
                />
              </Card>
            )}

            <Card className="border-border/50 bg-card/50 backdrop-blur">
              <CardContent className="p-6 space-y-4">
                <div className="flex items-center gap-2 border-b border-border/50 pb-3 mb-4">
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  <h3 className="font-bold text-lg">ملامح وجهك</h3>
                </div>

                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground text-sm">شكل الوجه</span>
                    <Badge className="bg-primary/20 text-primary border-primary/30 font-bold">
                      {faceShapeAr[analysis.face_shape ?? ""] || analysis.face_shape}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground text-sm">نوع الشعر</span>
                    <span className="font-medium text-sm">{hairTypeAr[analysis.hair_type ?? ""] || analysis.hair_type}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground text-sm">كثافة الشعر</span>
                    <span className="font-medium text-sm">{hairDensityAr[analysis.hair_density ?? ""] || analysis.hair_density}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground text-sm">لون البشرة</span>
                    <span className="font-medium text-sm">{skinToneAr[analysis.skin_tone ?? ""] || analysis.skin_tone}</span>
                  </div>
                  {analysis.confidence_score && (
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground text-sm">دقة التحليل</span>
                      <span className="font-medium text-sm text-emerald-400">
                        {Math.round((analysis.confidence_score as number) * 100)}%
                      </span>
                    </div>
                  )}
                </div>

                {analysis.analysis_ar && (
                  <div className="mt-4 pt-4 border-t border-border/50">
                    <p className="text-sm leading-relaxed text-muted-foreground">{analysis.analysis_ar}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="md:col-span-2 space-y-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              التسريحات المقترحة
              <span className="text-sm font-normal text-muted-foreground mr-2">({recommendations.length} توصية)</span>
            </h2>

            {recommendations.length === 0 && (
              <Card className="border-border/50 bg-card/30 p-8 text-center">
                <p className="text-muted-foreground">لم يتم إنشاء توصيات. حاول مرة أخرى بصورة أوضح.</p>
              </Card>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recommendations.map((rec, index) => {
                const typeInfo = recTypeAr[(rec as any).recommendation_type] || recTypeAr.good_match;
                return (
                  <Card
                    key={rec.id}
                    className="overflow-hidden border-border/50 bg-card/50 hover:border-primary/50 transition-all duration-300 group hover:shadow-[0_0_20px_rgba(201,168,76,0.1)]"
                  >
                    {rec.image_url ? (
                      <div className="aspect-video w-full overflow-hidden">
                        <img
                          src={rec.image_url}
                          alt={rec.hairstyle_name_ar ?? ""}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                        />
                      </div>
                    ) : (
                      <div className="aspect-video w-full bg-gradient-to-br from-primary/10 to-primary/5 flex items-center justify-center">
                        <Sparkles className="w-8 h-8 text-primary/40" />
                      </div>
                    )}
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h4 className="font-bold text-lg">{rec.hairstyle_name_ar}</h4>
                          <p className="text-xs text-muted-foreground">{rec.hairstyle_name}</p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className={`text-xs px-2 py-1 rounded-md font-bold ${typeInfo.color}`}>
                            {typeInfo.label}
                          </span>
                          <div className="flex items-center gap-1">
                            <Star className="w-3 h-3 text-primary fill-primary" />
                            <span className="text-xs font-bold text-primary">{rec.suitability_score}%</span>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                        {rec.ai_reason_ar}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in">
      <div className="text-center space-y-2">
        <h1 className="text-3xl font-bold">تحليل جديد</h1>
        <p className="text-muted-foreground">التقط صورة أو ارفع صورة موجودة لتحليل ملامح وجهك والحصول على توصيات مخصصة</p>
      </div>

      <Card className="border-dashed border-2 border-border/50 bg-card/30">
        <CardContent className="p-8">
          {image ? (
            <div className="space-y-6 flex flex-col items-center">
              <div className="relative rounded-2xl overflow-hidden shadow-2xl max-w-sm w-full border border-border">
                <img src={image} alt="معاينة" className="w-full h-auto" />
                <div className="absolute inset-0 ring-1 ring-inset ring-black/10 rounded-2xl"></div>
              </div>
              <div className="flex gap-4 w-full max-w-sm">
                <Button variant="outline" className="flex-1" onClick={() => setImage(null)}>إلغاء</Button>
                <Button className="flex-1 gap-2" onClick={handleAnalyze}>
                  <Sparkles size={18} />
                  تحليل الآن
                </Button>
              </div>
            </div>
          ) : isCapturing ? (
            <div className="space-y-6 flex flex-col items-center">
              <div className="rounded-2xl overflow-hidden shadow-xl max-w-md w-full border border-primary/50 relative">
                <Webcam
                  audio={false}
                  ref={webcamRef}
                  screenshotFormat="image/jpeg"
                  screenshotQuality={0.85}
                  className="w-full h-auto"
                  videoConstraints={{ facingMode: "user" }}
                />
                <div className="absolute inset-0 border-2 border-primary/20 rounded-2xl pointer-events-none">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-64 border-2 border-dashed border-primary/50 rounded-[40%] opacity-50"></div>
                </div>
              </div>
              <div className="flex gap-4 w-full max-w-md">
                <Button variant="outline" className="flex-1" onClick={() => setIsCapturing(false)}>إلغاء</Button>
                <Button className="flex-1 gap-2" onClick={capturePhoto}>
                  <Camera size={18} />
                  التقاط الصورة
                </Button>
              </div>
            </div>
          ) : (
            <div className="py-12 flex flex-col items-center justify-center space-y-6 text-center">
              <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-2">
                <Camera className="w-10 h-10 text-primary" />
              </div>
              <div className="space-y-2">
                <h3 className="text-xl font-bold">صورة واضحة لوجهك</h3>
                <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                  للحصول على أفضل النتائج، تأكد من إضاءة الوجه جيداً وأن يكون الوجه مكشوفاً بالكامل
                </p>
              </div>

              <div className="grid grid-cols-3 gap-3 text-center w-full max-w-sm mt-2">
                {[
                  { icon: "☀️", label: "إضاءة جيدة" },
                  { icon: "👤", label: "وجه واضح" },
                  { icon: "📸", label: "صورة حديثة" },
                ].map((tip) => (
                  <div key={tip.label} className="bg-card/50 border border-border/30 rounded-lg p-2">
                    <div className="text-xl">{tip.icon}</div>
                    <p className="text-xs text-muted-foreground mt-1">{tip.label}</p>
                  </div>
                ))}
              </div>

              <input
                type="file"
                accept="image/jpeg, image/png, image/webp"
                className="hidden"
                ref={fileInputRef}
                onChange={handleFileUpload}
              />

              <div className="flex flex-col sm:flex-row gap-4 w-full max-w-sm mt-4">
                <Button className="flex-1 gap-2 h-12" onClick={() => setIsCapturing(true)}>
                  <Camera size={20} />
                  استخدام الكاميرا
                </Button>
                <Button variant="outline" className="flex-1 gap-2 h-12" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={20} />
                  رفع صورة
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
