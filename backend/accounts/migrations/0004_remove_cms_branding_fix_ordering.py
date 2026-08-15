from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0003_payment_method_plan_status'),
    ]

    operations = [
        # Drop WebsiteCMS table
        migrations.DeleteModel(
            name='WebsiteCMS',
        ),
        # Drop PlatformBranding table
        migrations.DeleteModel(
            name='PlatformBranding',
        ),
        # Fix UnorderedObjectListWarning — add ordering to CompanySettings
        migrations.AlterModelOptions(
            name='companysettings',
            options={
                'ordering': ['company__name'],
                'verbose_name': 'Company Settings',
                'verbose_name_plural': 'Company Settings',
            },
        ),
        # Fix UnorderedObjectListWarning — add ordering to SystemSettings
        migrations.AlterModelOptions(
            name='systemsettings',
            options={
                'ordering': ['id'],
                'verbose_name': 'System Settings',
                'verbose_name_plural': 'System Settings',
            },
        ),
    ]
