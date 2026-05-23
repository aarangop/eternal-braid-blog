# Terraform Infrastructure

This directory will contain Terraform configuration for:

- AWS S3 bucket (blog content storage)
- IAM users and policies (minimal S3 access)
- Neon Postgres database (if Terraform provider available)

## Usage

```bash
# Initialize Terraform
terraform init

# Preview changes
terraform plan

# Apply changes
terraform apply

# Destroy infrastructure (use with caution)
terraform destroy
```

## Future Specifications

Infrastructure configuration will be added in upcoming specifications following the SDD workflow.
