.class public Lbd/amarhishab/app/BioNeg;
.super Ljava/lang/Object;
.implements Landroid/content/DialogInterface$OnClickListener;


# instance fields
.field private act:Lbd/amarhishab/app/MainActivity;


# direct methods
.method public constructor <init>(Lbd/amarhishab/app/MainActivity;)V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Lbd/amarhishab/app/BioNeg;->act:Lbd/amarhishab/app/MainActivity;

    return-void
.end method


# virtual methods
.method public onClick(Landroid/content/DialogInterface;I)V
    .locals 2

    iget-object v0, p0, Lbd/amarhishab/app/BioNeg;->act:Lbd/amarhishab/app/MainActivity;

    const-string v1, "javascript:window.__bio&&window.__bio(0)"

    invoke-virtual {v0, v1}, Lbd/amarhishab/app/MainActivity;->cb(Ljava/lang/String;)V

    return-void
.end method
