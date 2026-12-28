import os
import json
import base64
import hmac
import hashlib
import urllib.request
from django.utils import timezone
from django.db import transaction
from .models import PaymentTransaction, Fee

def get_razorpay_keys():
    return os.getenv('RAZORPAY_KEY_ID', '').strip(), os.getenv('RAZORPAY_KEY_SECRET', '').strip()

def create_order(fee, amount, student):
    razor_key, razor_secret = get_razorpay_keys()
    mode = 'test'
    timestamp_str = timezone.now().strftime('%Y%m%d%H%M%S%f')
    order_id = f'edu_test_{timestamp_str}'
    
    if razor_key and razor_secret:
        mode = 'razorpay'
        payload = json.dumps({
            'amount': int(round(float(amount) * 100)),
            'currency': 'INR',
            'receipt': f'EDU-{timestamp_str[:12]}',
            'payment_capture': 1
        }).encode()
        req = urllib.request.Request(
            'https://api.razorpay.com/v1/orders',
            data=payload,
            headers={
                'Content-Type': 'application/json',
                'Authorization': 'Basic ' + base64.b64encode(f'{razor_key}:{razor_secret}'.encode()).decode()
            },
            method='POST'
        )
        try:
            with urllib.request.urlopen(req, timeout=15) as response:
                remote = json.loads(response.read().decode())
            order_id = remote['id']
        except Exception as exc:
            return None, f'Razorpay API error: {exc}'

    receipt_no = f'EDU-{timezone.now().year}-{PaymentTransaction.objects.count()+1:06d}'
    tx = PaymentTransaction.objects.create(
        student=student,
        fee=fee,
        order_id=order_id,
        amount=amount,
        status='created',
        receipt_no=receipt_no,
        metadata={'mode': mode}
    )
    return tx, None

def verify_signature(order_id, payment_id, signature):
    _, razor_secret = get_razorpay_keys()
    if not razor_secret:
        return True  # Development/test mode
    expected = hmac.new(razor_secret.encode(), f'{order_id}|{payment_id}'.encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)

def confirm_payment(tx, payment_id, signature, payment_method='online'):
    with transaction.atomic():
        tx = PaymentTransaction.objects.select_for_update().select_related('fee').get(pk=tx.pk)
        if tx.status != 'captured':
            tx.payment_id = payment_id
            tx.signature = signature
            tx.status = 'captured'
            tx.payment_method = payment_method
            tx.paid_at = timezone.now()
            tx.save()
            
            fee = tx.fee
            fee.amount_paid = float(fee.amount_paid) + float(tx.amount)
            pending = max(float(fee.amount_due) + float(fee.fine_amount) - float(fee.amount_paid), 0.0)
            if pending <= 0:
                fee.payment_status = 'Paid'
            else:
                fee.payment_status = 'Partially Paid'
            fee.save(update_fields=['amount_paid', 'payment_status'])
    return tx

def process_refund(tx):
    if tx.status != 'captured':
        return False, 'Only captured payments can be refunded.'
    with transaction.atomic():
        tx.status = 'refunded'
        tx.refunded_at = timezone.now()
        tx.save(update_fields=['status', 'refunded_at'])
        
        fee = tx.fee
        fee.amount_paid = max(float(fee.amount_paid) - float(tx.amount), 0.0)
        pending = max(float(fee.amount_due) + float(fee.fine_amount) - float(fee.amount_paid), 0.0)
        if pending >= float(fee.amount_due):
            fee.payment_status = 'Pending'
        else:
            fee.payment_status = 'Partially Paid'
        fee.save(update_fields=['amount_paid', 'payment_status'])
    return True, None
