import React, { useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useGetSettings, useUpdateSettings, useValidateApiKey, getGetSettingsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Key, Save, CheckCircle2, XCircle, ShieldAlert, Info } from "lucide-react";

const settingsSchema = z.object({
  gemini_api_key: z.string().min(1, "مفتاح API مطلوب"),
});

const prefsSchema = z.object({
  gemini_model: z.string(),
  theme: z.string(),
  email_notifications: z.boolean(),
});

// All available Gemini models with metadata
const GEMINI_MODELS = [
  // Free tier
  { value: "gemini-2.0-flash-lite",  label: "Gemini 2.0 Flash Lite",  tier: "free",  desc: "الأسرع والأقل استهلاكاً — موصى به للاستخدام المكثف" },
  { value: "gemini-2.0-flash",       label: "Gemini 2.0 Flash",       tier: "free",  desc: "سريع وقوي — الأحدث من Google (15 طلب/دقيقة)" },
  { value: "gemini-1.5-flash",       label: "Gemini 1.5 Flash",       tier: "free",  desc: "مستقر وموثوق — خيار جيد للمبتدئين" },
  { value: "gemini-1.5-flash-8b",    label: "Gemini 1.5 Flash 8B",    tier: "free",  desc: "خفيف جداً — أسرع استجابة مع جودة معقولة" },
  // Paid / higher quota
  { value: "gemini-1.5-pro",         label: "Gemini 1.5 Pro",         tier: "paid",  desc: "جودة عالية — أفضل دقة في التحليل (مدفوع)" },
  { value: "gemini-2.0-pro-exp",     label: "Gemini 2.0 Pro Exp",     tier: "paid",  desc: "أحدث النماذج التجريبية من Google (مدفوع)" },
];

export default function Settings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: settings, isLoading } = useGetSettings({
    query: { queryKey: getGetSettingsQueryKey() }
  });

  const updateMutation = useUpdateSettings();
  const validateMutation = useValidateApiKey();
  const [isValidated, setIsValidated] = React.useState<boolean | null>(null);
  const [validationMsg, setValidationMsg] = React.useState("");

  const apiForm = useForm<z.infer<typeof settingsSchema>>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { gemini_api_key: "" },
  });

  const prefsForm = useForm<z.infer<typeof prefsSchema>>({
    resolver: zodResolver(prefsSchema),
    defaultValues: { gemini_model: "gemini-2.0-flash-lite", theme: "dark", email_notifications: false },
  });

  const initRef = useRef(false);

  useEffect(() => {
    if (settings && !initRef.current) {
      prefsForm.reset({
        gemini_model: settings.gemini_model || "gemini-2.0-flash-lite",
        theme: settings.theme || "dark",
        email_notifications: settings.email_notifications || false,
      });
      initRef.current = true;
    }
  }, [settings, prefsForm]);

  const onValidateApiKey = (data: z.infer<typeof settingsSchema>) => {
    setIsValidated(null);
    setValidationMsg("");
    validateMutation.mutate({ data: { api_key: data.gemini_api_key } }, {
      onSuccess: (res) => {
        setIsValidated(res.valid ?? true);
        setValidationMsg(res.message || "");
        if (res.valid !== false) {
          toast({ title: "✓ تم حفظ المفتاح", description: res.message });
          queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
        } else {
          toast({ title: "مفتاح API غير صالح", description: res.message, variant: "destructive" });
        }
      },
      onError: () => {
        setIsValidated(null);
        toast({ title: "فشل الاتصال", description: "تعذر الوصول للخادم. حاول مرة أخرى", variant: "destructive" });
      },
    });
  };

  const onSavePrefs = (data: z.infer<typeof prefsSchema>) => {
    updateMutation.mutate({ data }, {
      onSuccess: () => {
        toast({ title: "✓ تم حفظ الإعدادات" });
        queryClient.invalidateQueries({ queryKey: getGetSettingsQueryKey() });
      },
      onError: () => toast({ title: "خطأ", description: "لم يتم حفظ الإعدادات", variant: "destructive" }),
    });
  };

  if (isLoading) return <div className="p-8">جاري تحميل الإعدادات...</div>;

  const currentModel = GEMINI_MODELS.find(m => m.value === settings?.gemini_model);

  return (
    <div className="space-y-8 max-w-3xl animate-in fade-in">
      <div>
        <h1 className="text-3xl font-bold mb-2">الإعدادات</h1>
        <p className="text-muted-foreground">إدارة تفضيلات حسابك ومفاتيح API</p>
      </div>

      {/* API Key Card */}
      <Card className={`border-2 ${settings?.has_gemini_api_key ? "border-emerald-500/30" : "border-primary/50 shadow-[0_0_20px_rgba(201,168,76,0.1)]"} bg-card/60 backdrop-blur-sm`}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="w-5 h-5 text-primary" />
            مفتاح Gemini API
          </CardTitle>
          <CardDescription>
            مفتاحك الشخصي من Google AI Studio. يُخزَّن بأمان ولا يُشارك مع أحد.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {settings?.has_gemini_api_key ? (
            <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-500 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-emerald-400">مفتاح API نشط</h4>
                <p className="text-sm text-emerald-500/80 mt-1">التطبيق جاهز للتحليل. أدخل مفتاحاً جديداً أدناه فقط إذا أردت تغييره.</p>
                {currentModel && (
                  <p className="text-xs text-emerald-500/60 mt-1">
                    النموذج الحالي: <span className="font-mono">{currentModel.label}</span>
                    <Badge className={`mr-2 text-[10px] px-1.5 ${currentModel.tier === "free" ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"}`}>
                      {currentModel.tier === "free" ? "مجاني" : "مدفوع"}
                    </Badge>
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="font-medium text-primary">مطلوب للتشغيل</h4>
                <p className="text-sm text-primary/80 mt-1">
                  احصل على مفتاح مجاني من{" "}
                  <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer" className="underline">
                    Google AI Studio
                  </a>
                  {" "}والصقه هنا.
                </p>
              </div>
            </div>
          )}

          <Form {...apiForm}>
            <form onSubmit={apiForm.handleSubmit(onValidateApiKey)} className="space-y-3">
              <FormField
                control={apiForm.control}
                name="gemini_api_key"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>مفتاح API الجديد</FormLabel>
                    <div className="flex gap-2">
                      <FormControl>
                        <Input
                          type="password"
                          placeholder="AIzaSy..."
                          {...field}
                          dir="ltr"
                          className="font-mono text-left"
                        />
                      </FormControl>
                      <Button type="submit" disabled={validateMutation.isPending || !field.value} className="min-w-32">
                        {validateMutation.isPending ? "جاري التحقق..." : "حفظ وتحقق"}
                      </Button>
                    </div>
                    {isValidated === false && (
                      <p className="text-sm text-destructive flex items-center gap-1 mt-1">
                        <XCircle className="w-4 h-4" /> {validationMsg || "المفتاح غير صالح"}
                      </p>
                    )}
                    {isValidated === true && (
                      <p className="text-sm text-emerald-400 flex items-center gap-1 mt-1">
                        <CheckCircle2 className="w-4 h-4" /> {validationMsg}
                      </p>
                    )}
                    <FormMessage />
                  </FormItem>
                )}
              />
            </form>
          </Form>
        </CardContent>
      </Card>

      {/* Model Selection Card */}
      <Card className="border-border/50 bg-card/40 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info className="w-5 h-5 text-primary" />
            اختيار النموذج
          </CardTitle>
          <CardDescription>
            النماذج المجانية تدعم الخطة المجانية من Google AI. النماذج المدفوعة تتطلب اشتراكاً في Google Cloud.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* Rate limit info box */}
          <div className="mb-6 p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg text-sm space-y-2">
            <p className="font-medium text-blue-400">📊 حصة الاستخدام اليومية (الخطة المجانية):</p>
            <div className="grid grid-cols-2 gap-2 text-blue-300/80">
              <span>• Gemini 2.0 Flash Lite: <strong>1500 طلب/يوم</strong></span>
              <span>• Gemini 2.0 Flash: <strong>1500 طلب/يوم</strong></span>
              <span>• Gemini 1.5 Flash: <strong>1500 طلب/يوم</strong></span>
              <span>• Gemini 1.5 Flash 8B: <strong>1500 طلب/يوم</strong></span>
            </div>
            <p className="text-blue-300/60 text-xs">⚡ إذا ظهر خطأ 429، غيّر النموذج أو انتظر دقيقة واحدة ثم أعد المحاولة</p>
          </div>

          <Form {...prefsForm}>
            <form onSubmit={prefsForm.handleSubmit(onSavePrefs)} className="space-y-6">
              <FormField
                control={prefsForm.control}
                name="gemini_model"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>نموذج الذكاء الاصطناعي</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value} dir="rtl">
                      <FormControl>
                        <SelectTrigger className="h-auto py-3">
                          <SelectValue placeholder="اختر النموذج" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <div className="px-2 py-1 text-xs text-muted-foreground font-medium border-b border-border/50 mb-1">
                          ✅ نماذج مجانية (موصى بها)
                        </div>
                        {GEMINI_MODELS.filter(m => m.tier === "free").map(m => (
                          <SelectItem key={m.value} value={m.value} className="py-3">
                            <div className="flex items-center justify-between gap-4 w-full">
                              <div>
                                <div className="font-medium">{m.label}</div>
                                <div className="text-xs text-muted-foreground">{m.desc}</div>
                              </div>
                              <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px] shrink-0">مجاني</Badge>
                            </div>
                          </SelectItem>
                        ))}
                        <div className="px-2 py-1 text-xs text-muted-foreground font-medium border-b border-t border-border/50 my-1">
                          💎 نماذج مدفوعة (جودة أعلى)
                        </div>
                        {GEMINI_MODELS.filter(m => m.tier === "paid").map(m => (
                          <SelectItem key={m.value} value={m.value} className="py-3">
                            <div className="flex items-center justify-between gap-4 w-full">
                              <div>
                                <div className="font-medium">{m.label}</div>
                                <div className="text-xs text-muted-foreground">{m.desc}</div>
                              </div>
                              <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-[10px] shrink-0">مدفوع</Badge>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      إذا ظهر خطأ "تجاوز الحصة"، اختر <strong>Gemini 2.0 Flash Lite</strong> فهو الأكثر استيعاباً
                    </FormDescription>
                  </FormItem>
                )}
              />

              <FormField
                control={prefsForm.control}
                name="email_notifications"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border border-border/50 p-4 bg-background/50">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">إشعارات البريد</FormLabel>
                      <FormDescription>استلام نصائح ونتائج تسريحات الشعر دورياً</FormDescription>
                    </div>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />

              <Button type="submit" disabled={updateMutation.isPending} className="gap-2">
                <Save className="w-4 h-4" />
                {updateMutation.isPending ? "جاري الحفظ..." : "حفظ الإعدادات"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
