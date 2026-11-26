.class public Lbd/amarhishab/app/Bio;
.super Ljava/lang/Object;
.implements Ljava/lang/Runnable;


# instance fields
.field private act:Lbd/amarhishab/app/MainActivity;


# direct methods
.method public constructor <init>(Lbd/amarhishab/app/MainActivity;)V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lbd/amarhishab/app/Bio;->act:Lbd/amarhishab/app/MainActivity;

    return-void
.end method


# virtual methods
.method public run()V
    .locals 6

    :try_s
    iget-object v0, p0, Lbd/amarhishab/app/Bio;->act:Lbd/amarhishab/app/MainActivity;

    new-instance v1, Landroid/hardware/biometrics/BiometricPrompt$Builder;

    invoke-direct {v1, v0}, Landroid/hardware/biometrics/BiometricPrompt$Builder;-><init>(Landroid/content/Context;)V

    const-string v2, "আমার হিসাব"

    invoke-virtual {v1, v2}, Landroid/hardware/biometrics/BiometricPrompt$Builder;->setTitle(Ljava/lang/CharSequence;)Landroid/hardware/biometrics/BiometricPrompt$Builder;

    move-result-object v1

    invoke-virtual {v0}, Landroid/content/Context;->getMainExecutor()Ljava/util/concurrent/Executor;

    move-result-object v3

    new-instance v4, Lbd/amarhishab/app/BioNeg;

    invoke-direct {v4, v0}, Lbd/amarhishab/app/BioNeg;-><init>(Lbd/amarhishab/app/MainActivity;)V

    const-string v2, "PIN দিন"

    invoke-virtual {v1, v2, v3, v4}, Landroid/hardware/biometrics/BiometricPrompt$Builder;->setNegativeButton(Ljava/lang/CharSequence;Ljava/util/concurrent/Executor;Landroid/content/DialogInterface$OnClickListener;)Landroid/hardware/biometrics/BiometricPrompt$Builder;

    move-result-object v1

    sget v5, Landroid/os/Build$VERSION;->SDK_INT:I

    const/16 v2, 0x1e

    if-lt v5, v2, :cond_0

    const/16 v2, 0xff

    invoke-virtual {v1, v2}, Landroid/hardware/biometrics/BiometricPrompt$Builder;->setAllowedAuthenticators(I)Landroid/hardware/biometrics/BiometricPrompt$Builder;

    move-result-object v1

    :cond_0
    invoke-virtual {v1}, Landroid/hardware/biometrics/BiometricPrompt$Builder;->build()Landroid/hardware/biometrics/BiometricPrompt;

    move-result-object v1

    new-instance v2, Landroid/os/CancellationSignal;

    invoke-direct {v2}, Landroid/os/CancellationSignal;-><init>()V

    new-instance v4, Lbd/amarhishab/app/BioCb;

    invoke-direct {v4, v0}, Lbd/amarhishab/app/BioCb;-><init>(Lbd/amarhishab/app/MainActivity;)V

    invoke-virtual {v1, v2, v3, v4}, Landroid/hardware/biometrics/BiometricPrompt;->authenticate(Landroid/os/CancellationSignal;Ljava/util/concurrent/Executor;Landroid/hardware/biometrics/BiometricPrompt$AuthenticationCallback;)V
    :try_e
    .catch Ljava/lang/Throwable; {:try_s .. :try_e} :catch_0

    return-void

    :catch_0
    iget-object v0, p0, Lbd/amarhishab/app/Bio;->act:Lbd/amarhishab/app/MainActivity;

    const-string v1, "javascript:window.__bio&&window.__bio(0)"

    invoke-virtual {v0, v1}, Lbd/amarhishab/app/MainActivity;->cb(Ljava/lang/String;)V

    return-void
.end method
